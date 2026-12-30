<?php
declare(strict_types=1);

// Admins can edit public content. Moderation alone never grants this role.
function studio_admin_ids(array $config): array
{
    $ids = $config['site_admin_ids'] ?? null;
    return is_array($ids) ? array_values(array_filter($ids, static fn($id) => is_int($id) && $id > 0)) : [];
}

function studio_enabled(array $config): bool
{
    return (bool) studio_admin_ids($config);
}

function studio_admin(array $config, int $user): bool
{
    return in_array($user, studio_admin_ids($config), true);
}

function studio_tracking(array $config): bool
{
    return ($config['presence_enabled'] ?? false) === true && studio_enabled($config);
}
