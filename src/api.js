import axios from 'axios';
import { getConfig, setConfig } from './config.js';

const BASE_URL = 'https://api.lyft.com/v1';

// ============================================================
// Authentication
// ============================================================

async function getAccessToken() {
  const clientId = getConfig('clientId');
  const clientSecret = getConfig('clientSecret');

  if (!clientId || !clientSecret) {
    throw new Error('Client credentials not configured. Run: lyft config set --client-id YOUR_ID --client-secret YOUR_SECRET');
  }

  const cachedToken = getConfig('accessToken');
  const expiry = getConfig('tokenExpiry');

  // Return cached token if still valid (with 5 min buffer)
  if (cachedToken && expiry > Date.now() + (5 * 60 * 1000)) {
    return cachedToken;
  }

  // Request new token
  try {
    const response = await axios.post('https://api.lyft.com/oauth/token',
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        auth: {
          username: clientId,
          password: clientSecret
        }
      }
    );

    const token = response.data.access_token;
    const expiresIn = response.data.expires_in; // seconds
    const newExpiry = Date.now() + (expiresIn * 1000);

    setConfig('accessToken', token);
    setConfig('tokenExpiry', newExpiry);

    return token;
  } catch (error) {
    if (error.response?.status === 401) {
      throw new Error('Invalid client credentials');
    }
    throw new Error(`Authentication failed: ${error.message}`);
  }
}

async function request(endpoint, options = {}) {
  const token = await getAccessToken();

  try {
    const response = await axios({
      method: options.method || 'GET',
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      params: options.params,
      data: options.data
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.error_description) {
      throw new Error(`API Error: ${error.response.data.error_description}`);
    }
    if (error.response?.data?.error) {
      throw new Error(`API Error: ${error.response.data.error}`);
    }
    throw new Error(`Request failed: ${error.message}`);
  }
}

// ============================================================
// Public Endpoints (Cost & ETA estimates)
// ============================================================

/**
 * Get cost estimates between two locations
 */
export async function getCostEstimate(startLat, startLng, endLat, endLng, rideType = null) {
  const params = {
    start_lat: startLat,
    start_lng: startLng
  };

  if (endLat !== null && endLng !== null) {
    params.end_lat = endLat;
    params.end_lng = endLng;
  }

  if (rideType) {
    params.ride_type = rideType;
  }

  return await request('/cost', { params });
}

/**
 * Get ETA estimates for a location
 */
export async function getETAEstimate(lat, lng, destinationLat = null, destinationLng = null, rideType = null) {
  const params = {
    lat,
    lng
  };

  if (destinationLat !== null && destinationLng !== null) {
    params.destination_lat = destinationLat;
    params.destination_lng = destinationLng;
  }

  if (rideType) {
    params.ride_type = rideType;
  }

  return await request('/eta', { params });
}

/**
 * Get nearby drivers
 */
export async function getNearbyDrivers(lat, lng) {
  return await request('/drivers', {
    params: { lat, lng }
  });
}

/**
 * Get available ride types at a location
 */
export async function getRideTypes(lat, lng, rideType = null) {
  const params = { lat, lng };
  if (rideType) {
    params.ride_type = rideType;
  }
  return await request('/ridetypes', { params });
}

// ============================================================
// Authenticated User Endpoints
// ============================================================

/**
 * Request a new ride
 */
export async function requestRide(origin, destination, rideType, costToken = null) {
  const data = {
    origin,
    destination,
    ride_type: rideType
  };

  if (costToken) {
    data.cost_token = costToken;
  }

  return await request('/rides', {
    method: 'POST',
    data
  });
}

/**
 * Get ride details by ID
 */
export async function getRideDetails(rideId) {
  return await request(`/rides/${rideId}`);
}

/**
 * Cancel a ride
 */
export async function cancelRide(rideId, cancelConfirmationToken = null) {
  const data = cancelConfirmationToken ? { cancel_confirmation_token: cancelConfirmationToken } : {};
  return await request(`/rides/${rideId}/cancel`, {
    method: 'POST',
    data
  });
}

/**
 * Update ride destination
 */
export async function updateDestination(rideId, lat, lng, address = null) {
  const data = {
    lat,
    lng
  };

  if (address) {
    data.address = address;
  }

  return await request(`/rides/${rideId}/destination`, {
    method: 'PUT',
    data
  });
}

/**
 * Rate and tip a ride
 */
export async function rateRide(rideId, rating, tipAmount = null, feedback = null) {
  const data = { rating };

  if (tipAmount !== null) {
    data.tip_amount = tipAmount;
  }

  if (feedback) {
    data.feedback = feedback;
  }

  return await request(`/rides/${rideId}/rating`, {
    method: 'PUT',
    data
  });
}

/**
 * Get ride history
 */
export async function getRideHistory(startTime, endTime = null, limit = 10) {
  const params = {
    start_time: startTime,
    limit: Math.min(limit, 50)
  };

  if (endTime) {
    params.end_time = endTime;
  }

  return await request('/rides', { params });
}

/**
 * Get ride receipt
 */
export async function getRideReceipt(rideId) {
  return await request(`/rides/${rideId}/receipt`);
}

/**
 * Get user profile
 */
export async function getUserProfile() {
  return await request('/profile');
}
