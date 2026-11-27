export const fileStorageOpenApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Vyapaar NextGEN — File Storage Service',
    version: '0.1.0',
    description: 'Centralized multi-tenant private file storage with magic-byte validation, SHA-256 integrity, versioning, retention, and quota enforcement.'
  },
  paths: {
    '/api/v1/files/upload': { post: { summary: 'Upload and validate a file' } },
    '/api/v1/files/upload-session': { post: { summary: 'Create reserved upload session' } },
    '/api/v1/files': { get: { summary: 'List organization files' } },
    '/api/v1/files/{id}/download': { get: { summary: 'Securely download file' } },
    '/api/v1/files/{id}/verify-integrity': { post: { summary: 'Verify SHA-256 checksum' } }
  }
};
