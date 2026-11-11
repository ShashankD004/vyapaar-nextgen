import React from 'react';
import { useAuthorization } from './useAuthorization.js';

/**
 * Declarative Authorization Guard Component.
 * Conditionally renders UI elements based on granted permissions.
 *
 * @param {Object} props
 * @param {string} [props.permission] - Single required permission
 * @param {string[]} [props.any] - Render if user has at least one of these permissions
 * @param {string[]} [props.all] - Render if user has all of these permissions
 * @param {React.ReactNode} [props.fallback] - Fallback UI if unauthorized
 * @param {React.ReactNode} props.children - Protected UI elements
 * @param {Object} [props.auth] - Optional pre-computed auth object from useAuthorization
 */
export function Can({
  permission,
  any: anyPermissions,
  all: allPermissions,
  fallback = null,
  auth = null,
  children
}) {
  const defaultAuth = useAuthorization();
  const authorization = auth || defaultAuth;

  if (authorization.loading) {
    return null;
  }

  let isAuthorized = false;

  if (permission) {
    isAuthorized = authorization.hasPermission(permission);
  } else if (anyPermissions && anyPermissions.length > 0) {
    isAuthorized = authorization.hasAnyPermission(anyPermissions);
  } else if (allPermissions && allPermissions.length > 0) {
    isAuthorized = authorization.hasAllPermissions(allPermissions);
  }

  return isAuthorized ? <>{children}</> : <>{fallback}</>;
}
