/**
 * Base API client for Vyapaar NextGEN Frontend
 */

const API_BASE_URL = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000';

export async function fetchGatewayHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Gateway returned HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    return {
      status: 'offline',
      error: err.message
    };
  }
}

