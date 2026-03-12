import AsyncStorage from '@react-native-async-storage/async-storage';

// Use local network IP for testing since tunnel is down
const API_BASE_URL = 'http://192.168.1.3:8000/api';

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
      console.log('Attempting logout...');
      
      // Clear stored data first
      await AsyncStorage.removeItem('auth_token');
      await AsyncStorage.removeItem('user_data');
      
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/logout`, {
        method: 'POST',
        headers,
      });

      console.log('Logout response status:', response.status);

      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout request fails, data is already cleared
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

  async getOnlineRidersCount() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/online-riders-count`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch online riders' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getRiderStatus() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/status`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to get rider status' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async goOnline(mode = 'stand_by') {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/go-online`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode }),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to go online' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async goOffline() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/go-offline`, {
        method: 'POST',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to go offline' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getRiderVehicles() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/vehicles`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to get rider vehicles' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async createVehicle(vehicleData) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/vehicles`, {
        method: 'POST',
        headers,
        body: JSON.stringify(vehicleData),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.errors || data.message || 'Failed to create vehicle' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  // Customer methods
  async getBookings() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/bookings`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch bookings' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getCustomerAddresses() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/customer/addresses`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch customer addresses' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async createCustomerAddress(addressData) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/customer/addresses`, {
        method: 'POST',
        headers,
        body: JSON.stringify(addressData),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.errors || data.message || 'Failed to create customer address' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async bookRide(bookingData) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify(bookingData),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.errors || data.message || 'Failed to book ride' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async cancelBooking(bookingId) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to cancel booking' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async startRide(bookingId) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/bookings/${bookingId}/start-ride`, {
        method: 'PUT',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to start ride' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getCustomerBookings() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/customer/bookings`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch customer bookings' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async completeRide(bookingId) {
    try {
      const headers = await this.getHeaders();
      console.log('Complete ride headers:', headers);
      console.log('Complete ride URL:', `${this.baseURL}/bookings/${bookingId}/complete`);

      const response = await fetch(`${this.baseURL}/bookings/${bookingId}/complete`, {
        method: 'PUT',
        headers,
      });

      console.log('Complete ride response status:', response.status);

      const data = await response.json();
      console.log('Complete ride response data:', data);

      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to complete ride' };
      }
    } catch (error) {
      console.error('Complete ride error:', error);
      return { success: false, error: 'Network error' };
    }
  }

  // Rider methods
  async getRiderBookings() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/bookings`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch rider bookings' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getRiderStats() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/stats`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch rider stats' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async updateBookingStatus(bookingId, status) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status }),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to update booking status' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async acceptBooking(bookingId) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/rider/bookings/${bookingId}/accept`, {
        method: 'PUT',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to accept booking' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  // Admin methods
  async getAdminStats() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/stats`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch admin stats' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getUsers() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/users`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch users' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getAllBookings() {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/bookings`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch bookings' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async manageUser(userId, action) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/users/${userId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ action }),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to manage user' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async deleteUser(userId) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/users/${userId}`, {
        method: 'DELETE',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to delete user' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async getBookingDetails(bookingId) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/bookings/${bookingId}`, {
        method: 'GET',
        headers,
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to fetch booking details' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }

  async createBooking(bookingData) {
    try {
      const headers = await this.getHeaders();
      const response = await fetch(`${this.baseURL}/admin/bookings`, {
        method: 'POST',
        headers,
        body: JSON.stringify(bookingData),
      });

      const data = await response.json();
      if (response.ok) {
        return { success: true, data };
      } else {
        return { success: false, error: data.message || 'Failed to create booking' };
      }
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  }
}

export default new ApiService();
