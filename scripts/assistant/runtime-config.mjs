export function adapterEnvironment(config) {
    const prefix = config.channel.toUpperCase();
    return {
        [`${prefix}_ENABLED`]: config.enabled ? 'true' : 'false',
        [`${prefix}_ALLOWED_CHAT`]: config.chat,
        [`${prefix}_ALLOWED_USERS`]: config.users.join(','),
        [`${prefix}_BOT_TOKEN`]: config.token,
        ...(config.channel === 'slack' ? { SLACK_TEAM_ID: config.team } : {}),
    };
}
export function canDeliver(current, expected) {
    return Boolean(
        current?.enabled &&
        current.revision === expected.revision &&
        current.chat === expected.chat,
    );
}
