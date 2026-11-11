import { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchMyPermissions } from '../../services/api.js';

/**
 * Custom React Hook for Role-Based Access Control and Granular Permission Checking.
 *
 * @param {Object} options
 * @param {string} [options.token] - Current user JWT
 * @param {string} [options.organizationId] - Active organization UUID
 * @param {string[]} [options.initialPermissions] - Pre-loaded permissions
 * @param {string[]} [options.initialRoles] - Pre-loaded role names
 */
export function useAuthorization({
  token = null,
  organizationId = null,
  initialPermissions = null,
  initialRoles = null
} = {}) {
  const [permissions, setPermissions] = useState(
    () => new Set(initialPermissions || [])
  );
  const [roles, setRoles] = useState(() => initialRoles || []);
  const [loading, setLoading] = useState(Boolean(token && organizationId && !initialPermissions));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialPermissions) {
      setPermissions(new Set(initialPermissions));
      if (initialRoles) setRoles(initialRoles);
      setLoading(false);
      return;
    }

    if (!token || !organizationId) {
      setPermissions(new Set());
      setRoles([]);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchMyPermissions(token, organizationId)
      .then((res) => {
        if (!isMounted) return;
        if (res && res.data) {
          setPermissions(new Set(res.data.permissions || []));
          setRoles(res.data.roles || []);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Failed to load permissions');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [token, organizationId, initialPermissions, initialRoles]);

  const hasPermission = useCallback(
    (permissionKey) => {
      if (!permissionKey) return false;
      return permissions.has(permissionKey);
    },
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (permissionKeys = []) => {
      if (!permissionKeys || permissionKeys.length === 0) return false;
      return permissionKeys.some((key) => permissions.has(key));
    },
    [permissions]
  );

  const hasAllPermissions = useCallback(
    (permissionKeys = []) => {
      if (!permissionKeys || permissionKeys.length === 0) return false;
      return permissionKeys.every((key) => permissions.has(key));
    },
    [permissions]
  );

  const hasRole = useCallback(
    (roleName) => {
      if (!roleName) return false;
      return roles.some((r) => (typeof r === 'string' ? r === roleName : r.name === roleName));
    },
    [roles]
  );

  return useMemo(
    () => ({
      permissions: Array.from(permissions),
      roles,
      loading,
      error,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      hasRole
    }),
    [permissions, roles, loading, error, hasPermission, hasAnyPermission, hasAllPermissions, hasRole]
  );
}
