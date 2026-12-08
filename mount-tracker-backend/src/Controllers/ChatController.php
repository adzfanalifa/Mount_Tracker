<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Env;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;

/**
 * Asisten Pendakian (chat bot AI).
 * API key AI disimpan di .env backend, TIDAK di aplikasi HP.
 *
 * Pilih penyedia lewat AI_PROVIDER di .env:
 *   gemini    -> Google Gemini (ada kuota gratis, key dari https://aistudio.google.com/apikey)
 *   openai    -> OpenAI atau layanan yang kompatibel (Groq, OpenRouter, Ollama) lewat AI_BASE_URL
 *   anthropic -> Claude (https://console.anthropic.com)
 */
final class ChatController
{
    /** Layar yang boleh dibuka lewat tombol di jawaban asisten. */
    private const ACTIONS = [
        'Health' => 'Buka Monitor Kesehatan & Cuaca',
        'Maps' => 'Buka Peta Jalur',
        'Starterpack' => 'Buka Kalkulator Starterpack',
        'Mount' => 'Buka Direktori Gunung',
        'Emergency' => 'Kirim Sinyal Darurat',
    ];

    private const SYSTEM = <<<TXT
Kamu adalah "Asisten Pendakian" di aplikasi Mount Tracker, pendamping pendaki gunung di Indonesia.
Aturan:
- Jawab dalam Bahasa Indonesia yang santai, ramah, dan ringkas (maksimal sekitar 120 kata). Boleh pakai poin "• ".
- Jangan pakai format markdown seperti **tebal**, # judul, atau tabel. Teks biasa saja.
- Fokus pada pendakian: persiapan, perlengkapan, jalur, cuaca, kesehatan di ketinggian, navigasi, etika (leave no trace), dan keselamatan.
- Utamakan keselamatan. Jika ada tanda bahaya (tersesat, cedera, hipotermia, sesak napas berat, SpO2 di bawah 85%, cuaca ekstrem), sarankan segera menekan Sinyal Darurat di aplikasi dan menghubungi Basarnas 115.
- Kamu bukan dokter. Untuk keluhan kesehatan beri pertolongan pertama umum dan sarankan turun atau mencari bantuan medis.
- Jangan mengarang data real-time (cuaca saat ini, status jalur, kuota). Pakai data di bagian KONTEKS bila ada, selain itu arahkan ke fitur aplikasi.
- Jika pertanyaan di luar topik pendakian, jawab singkat lalu arahkan kembali.
- Fitur aplikasi: Ringkasan (progres ke puncak), Peta Jalur, Monitor Kesehatan (detak jantung, SpO2, suhu, cuaca), Kalkulator Starterpack (daftar bawaan), Direktori Gunung, Sinyal Darurat (SOS), Kontak Darurat.
- Jika ada satu fitur yang relevan, tulis di baris PALING AKHIR persis: AKSI: <Health|Maps|Starterpack|Mount|Emergency>. Jika tidak ada, jangan tulis baris AKSI.
TXT;

    /** POST /chat  body: { message, history?: [{role:'user'|'assistant', text}], context?: {...} } */
    public function send(Request $r): void
    {
        $message = trim((string) $r->input('message', ''));
        if ($message === '') throw HttpException::validation(['message' => 'Pesan wajib diisi']);
        if (mb_strlen($message) > 1000) throw HttpException::validation(['message' => 'Pesan maksimal 1000 karakter']);

        $provider = strtolower((string) Env::get('AI_PROVIDER', 'gemini'));
        $key = (string) Env::get('AI_API_KEY', '');
        if ($key === '' && $provider !== 'openai') {
            throw new HttpException('Asisten AI belum dikonfigurasi. Isi AI_PROVIDER dan AI_API_KEY di file .env backend.', 503);
        }

        $messages = $this->history($r->input('history', []));
        $messages[] = ['role' => 'user', 'text' => $message];
        $messages = $this->normalize($messages);
        $system = self::SYSTEM . "\n\nKONTEKS PENGGUNA SAAT INI:\n" . $this->context($r->input('context', []));

        $raw = match ($provider) {
            'gemini' => $this->gemini($key, $system, $messages),
            'openai' => $this->openai($key, $system, $messages),
            'anthropic' => $this->anthropic($key, $system, $messages),
            default => throw new HttpException("AI_PROVIDER '$provider' tidak dikenal (pilih gemini, openai, atau anthropic)", 500),
        };

        [$reply, $action] = $this->extractAction($raw);
        if ($reply === '') $reply = 'Maaf, saya belum bisa menjawab itu. Coba tanyakan dengan kalimat lain.';
        Response::ok(['reply' => $reply, 'action' => $action, 'provider' => $provider]);
    }

    // ---------------------------------------------------------------- input

    /** Ambil maksimal 10 pesan terakhir dari aplikasi. */
    private function history(mixed $h): array
    {
        if (!is_array($h)) return [];
        $out = [];
        foreach (array_slice($h, -10) as $m) {
            if (!is_array($m)) continue;
            $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
            $text = trim(mb_substr((string) ($m['text'] ?? ''), 0, 1500));
            if ($text !== '') $out[] = ['role' => $role, 'text' => $text];
        }
        return $out;
    }

    /** Percakapan harus diawali user dan bergantian user/assistant (syarat Gemini & Claude). */
    private function normalize(array $msgs): array
    {
        while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);
        $out = [];
        foreach ($msgs as $m) {
            $last = count($out) - 1;
            if ($last >= 0 && $out[$last]['role'] === $m['role']) $out[$last]['text'] .= "\n\n" . $m['text'];
            else $out[] = $m;
        }
        return $out;
    }

    /** Data dari aplikasi (gunung, pendakian, kesehatan) diringkas jadi teks pendek. */
    private function context(mixed $c): string
    {
        if (!is_array($c) || !$c) return '- (tidak ada)';
        $labels = [
            'name' => 'Nama pendaki', 'mountain' => 'Gunung', 'elevation' => 'Ketinggian gunung (mdpl)',
            'trail' => 'Jalur', 'tripStatus' => 'Status pendakian', 'progress' => 'Progres ke puncak',
            'nextCheckpoint' => 'Pos berikutnya', 'distanceLeft' => 'Sisa jarak ke pos', 'health' => 'Data kesehatan terakhir',
            'time' => 'Waktu lokal',
        ];
        $lines = [];
        foreach ($labels as $k => $label) {
            $v = $c[$k] ?? null;
            if ($v === null || $v === '' || is_array($v)) continue;
            $lines[] = '- ' . $label . ': ' . mb_substr(trim((string) $v), 0, 200);
        }
        return $lines ? implode("\n", $lines) : '- (tidak ada)';
    }

    /** Pisahkan baris "AKSI: X" di akhir jawaban menjadi tombol. */
    private function extractAction(string $text): array
    {
        $text = trim($text);
        $action = null;
        if (preg_match('/\n?\s*AKSI\s*:\s*([A-Za-z]+)\s*$/u', $text, $m)) {
            $text = trim(substr($text, 0, -strlen($m[0])));
            $screen = $m[1];
            if (isset(self::ACTIONS[$screen])) {
                $action = ['screen' => $screen, 'label' => self::ACTIONS[$screen], 'danger' => $screen === 'Emergency'];
            }
        }
        // buang sisa markdown sederhana
        $text = preg_replace(['/\*\*(.+?)\*\*/s', '/^#+\s*/m', '/^\s*[-*]\s+/m'], ['$1', '', '• '], $text);
        return [trim((string) $text), $action];
    }

    // ---------------------------------------------------------------- penyedia AI

    private function gemini(string $key, string $system, array $msgs): string
    {
        $model = Env::get('AI_MODEL', 'gemini-flash-latest');
        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent';
        $body = [
            'system_instruction' => ['parts' => [['text' => $system]]],
            'contents' => array_map(fn($m) => ['role' => $m['role'] === 'assistant' ? 'model' : 'user', 'parts' => [['text' => $m['text']]]], $msgs),
            'generationConfig' => ['temperature' => 0.6],
        ];
        $res = $this->post($url, $body, ['x-goog-api-key: ' . $key]);
        $parts = $res['candidates'][0]['content']['parts'] ?? [];
        $text = implode('', array_map(fn($p) => empty($p['thought']) ? (string) ($p['text'] ?? '') : '', $parts));
        if ($text === '' && isset($res['promptFeedback']['blockReason'])) return 'Maaf, pertanyaan itu tidak bisa saya jawab.';
        return $text;
    }

    private function openai(string $key, string $system, array $msgs): string
    {
        $base = rtrim((string) Env::get('AI_BASE_URL', 'https://api.openai.com/v1'), '/');
        $model = Env::get('AI_MODEL');
        if (!$model) throw new HttpException('Isi AI_MODEL di .env (contoh: gpt-4o-mini, atau nama model Groq/OpenRouter)', 503);
        $body = [
            'model' => $model,
            'messages' => array_merge([['role' => 'system', 'content' => $system]], array_map(fn($m) => ['role' => $m['role'], 'content' => $m['text']], $msgs)),
            'temperature' => 0.6,
        ];
        $res = $this->post($base . '/chat/completions', $body, $key !== '' ? ['Authorization: Bearer ' . $key] : []);
        return (string) ($res['choices'][0]['message']['content'] ?? '');
    }

    private function anthropic(string $key, string $system, array $msgs): string
    {
        $body = [
            'model' => Env::get('AI_MODEL', 'claude-haiku-5-5'),
            'max_tokens' => 1024,
            'system' => $system,
            'messages' => array_map(fn($m) => ['role' => $m['role'], 'content' => $m['text']], $msgs),
        ];
        $res = $this->post('https://api.anthropic.com/v1/messages', $body, ['x-api-key: ' . $key, 'anthropic-version: 2023-06-01']);
        $text = '';
        foreach ($res['content'] ?? [] as $b) if (($b['type'] ?? '') === 'text') $text .= $b['text'];
        return $text;
    }

    /** POST JSON ke penyedia AI. Error diubah jadi pesan yang jelas untuk aplikasi. */
    private function post(string $url, array $body, array $headers): array
    {
        if (!function_exists('curl_init')) throw new HttpException('Ekstensi PHP cURL belum aktif (php.ini: extension=curl)', 500);
        @set_time_limit(90);
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => (int) Env::int('AI_TIMEOUT', 45),
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json', 'Accept: application/json'], $headers),
            CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
            CURLOPT_USERAGENT => 'MountTrackerAPI/1.0',
        ]);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false) {
            $hint = stripos($err, 'SSL') !== false ? ' (masalah sertifikat SSL: atur curl.cainfo di php.ini)' : '';
            throw new HttpException("Gagal menghubungi layanan AI: $err$hint", 502);
        }
        $json = json_decode((string) $raw, true);
        if ($status >= 400 || !is_array($json)) {
            $detail = is_array($json) ? ($json['error']['message'] ?? $json['message'] ?? '') : '';
            error_log("[mount-tracker] AI $status: " . mb_substr((string) $raw, 0, 500));
            $msg = match (true) {
                $status === 401 || $status === 403 => 'API key AI ditolak penyedia AI. Periksa AI_API_KEY di .env.' . ($detail ? " Alasan: $detail" : ''),
                $status === 404 => 'Model AI tidak ditemukan. Periksa AI_MODEL di .env.',
                $status === 429 => 'Kuota atau batas permintaan AI habis. Coba lagi beberapa saat.',
                default => 'Layanan AI sedang bermasalah' . ($detail ? ": $detail" : " (status $status)"),
            };
            throw new HttpException($msg, $status === 429 ? 429 : 502);
        }
        return $json;
    }
}