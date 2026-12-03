export function retryDelay(attempt) {
    return Math.min(60000, 1000 * 2 ** Math.min(Math.max(attempt, 0), 6));
}
export function shouldStart(config, now, retryAt) {
    return (
        config.enabled === true &&
        config.desired === 'running' &&
        Boolean(config.destination) &&
        now >= retryAt
    );
}
export function ffmpegCaptureArgs(destination, display, sink) {
    return [
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        '-thread_queue_size',
        '512',
        '-f',
        'x11grab',
        '-draw_mouse',
        '0',
        '-framerate',
        '25',
        '-video_size',
        '1280x720',
        '-i',
        `${display}.0+0,0`,
        '-thread_queue_size',
        '512',
        '-f',
        'pulse',
        '-i',
        `${sink}.monitor`,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-tune',
        'zerolatency',
        '-pix_fmt',
        'yuv420p',
        '-g',
        '50',
        '-b:v',
        '2500k',
        '-maxrate',
        '2500k',
        '-bufsize',
        '5000k',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ar',
        '48000',
        '-ac',
        '2',
        ...(destination.startsWith('rtmps:')
            ? ['-tls_verify', '1', '-ca_file', '/etc/ssl/certs/ca-certificates.crt']
            : []),
        '-f',
        'flv',
        '-flvflags',
        'no_duration_filesize',
        '-progress',
        'pipe:1',
        destination,
    ];
}
