import AsyncStorage from '@react-native-async-storage/async-storage';

// Use HTTPS tunnel to Laravel backend
const API_BASE_URL = 'https://ready-dancers-stop.loca.lt/api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async getHeaders() {
    const token = await AsyncStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
  }

  async testConnection() {
    try {
      console.log('Testing connection to:', `${this.baseURL}/test`);
      
      const response = await fetch(`${this.baseURL}/test`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      console.log('Test response status:', response.status);
      
      const data = await response.json();
      console.log('Test response data:', data);

      return { success: response.ok, data };
    } catch (error) {
      console.error('Connection test error:', error);
      return { success: false, error: error.message };
    }
  }

  async login(email, password) {
    try {
      console.log('Attempting login to:', `${this.baseURL}/login`);
      
      const response = await fetch(`${this.baseURL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      console.log('Login response status:', response.status);
      
      const data = await response.json();
      console.log('Login response data:', data);

      if (response.ok) {
        // Store token and user data
        await AsyncStorage.setItem('auth_token', data.token);
        await AsyncStorage.setItem('user_data', JSON.stringify(data.user));
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  async register(userData) {
    try {
      console.log('Attempting registration to:', `${this.baseURL}/register`);
      console.log('Registration data:', userData);
      
      const response = await fetch(`${this.baseURL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      console.log('Register response status:', response.status);
      
      const data = await response.json();
      console.log('Register response data:', data);

      if (response.ok) {
        // Store token and user data
        await AsyncStorage.setItem('auth_token', data.token);
        await AsyncStorage.setItem('user_data', JSON.stringify(data.user));
        return { success: true, data };
      } else {
        return { success: false, error: data.errors || 'Registration failed' };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  async logout() {
    try {
      const headers = await this.getHeaders();
      await fetch(`${this.baseURL}/logout`, {
        method: 'POST',
        headers,
      });

      // Clear stored data
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      return { success: true };
    } catch (error) {
      // Even if logout request fails, clear local storage
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      return { success: true };
    }
  }

  async getProfile() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/profile`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();

      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch profile' };
      }
    } catch (error) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  async getUserData() {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  }

  async getToken() {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch (error) {
      return null;
    }
  }

  async isAuthenticated() {
    const token = await this.getToken();
    return !!token;
  }
}

export default new ApiService();
