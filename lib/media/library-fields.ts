export function libraryTypes(mediaKind: string) {
    if (mediaKind === 'video') {
        return ['video', 'ad', 'promo', 'fallback'];
    }

    if (mediaKind === 'audio') {
        return ['music', 'ad', 'promo'];
    }

    return ['image', 'ad', 'promo', 'overlay'];
}
