import Conf from 'conf';

const config = new Conf({
  projectName: 'ktmcp-lyft',
  schema: {
    clientId: {
      type: 'string',
      default: ''
    },
    clientSecret: {
      type: 'string',
      default: ''
    },
    accessToken: {
      type: 'string',
      default: ''
    },
    tokenExpiry: {
      type: 'number',
      default: 0
    }
  }
});

export function getConfig(key) {
  return config.get(key);
}

export function setConfig(key, value) {
  config.set(key, value);
}

export function getAllConfig() {
  return config.store;
}

export function clearConfig() {
  config.clear();
}

export function isConfigured() {
  return !!config.get('clientId') && !!config.get('clientSecret');
}

export function isAuthenticated() {
  const token = config.get('accessToken');
  const expiry = config.get('tokenExpiry');
  return !!token && expiry > Date.now();
}

export default config;
