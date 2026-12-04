export function hasActiveProfile(profile: { ativo?: boolean | undefined } | null | undefined) {
  return profile?.ativo === true;
}

export function isInactiveUserError(error: { code?: string | undefined; details?: string | undefined } | null | undefined) {
  return error?.code === "PT403" && error.details === "USER_INACTIVE";
}