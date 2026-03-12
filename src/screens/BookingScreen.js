import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import api from '../services/api';

const BookingScreen = ({ navigation }) => {
  const [addresses, setAddresses] = useState([]);
  const [showOthers, setShowOthers] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [paxModal, setPaxModal] = useState('');
  const [formData, setFormData] = useState({
    pickup_location_type: 'manual',
    pickup_subdivision: '',
    pickup_street: '',
    pickup_block: '',
    pickup_lot: '',
    dropoff_location_type: 'manual',
    dropoff_subdivision: '',
    dropoff_street: '',
    dropoff_block: '',
    dropoff_lot: '',
    pax: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    try {
      const result = await api.getCustomerAddresses();
      if (result.success) {
        setAddresses(result.data);
      }
    } catch (error) {
      console.error('Failed to load addresses:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleRouteSelect = (route) => {
    if (addresses.length === 0) {
      Alert.alert('Error', 'Please set your address first in My Location.');
      return;
    }
    setSelectedRoute(route);
    setModalVisible(true);
  };

  const handleModalSubmit = async () => {
    const paxNum = parseInt(paxModal);
    if (isNaN(paxNum) || paxNum < 1 || paxNum > 20) {
      Alert.alert('Error', 'Number of passengers must be between 1 and 20');
      return;
    }

    if (addresses.length === 0) {
      Alert.alert('Error', 'Please set your address first in My Location.');
      setModalVisible(false);
      setPaxModal('');
      return;
    }

    const home = addresses[0];
    if (!home || !home.subdivision || !home.street || !home.block || !home.lot) {
      Alert.alert('Error', 'Your address information is incomplete. Please update your address in My Location.');
      setModalVisible(false);
      setPaxModal('');
      return;
    }

    const homeAddress = `${home.subdivision}, ${home.street}, Block ${home.block}, Lot ${home.lot}`;
    const mainGate = 'Main Gate, Primera Subdivision';
    const subdivisionId = home.subdivision === 'primera' ? 1 : 2;

    let pickupLocation, dropoffLocation;

    if (selectedRoute === 'mainToHome') {
      pickupLocation = mainGate;
      dropoffLocation = homeAddress;
    } else if (selectedRoute === 'homeToMain') {
      pickupLocation = homeAddress;
      dropoffLocation = mainGate;
    }

    setIsLoading(true);
    try {
      const result = await api.bookRide({
        subdivision_id: subdivisionId,
        block_number: home.block,
        lot_number: home.lot,
        pickup_location: pickupLocation,
        dropoff_location: dropoffLocation,
        pax: paxNum,
      });

      if (result.success) {
        Alert.alert('Success', 'Booking created successfully!', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
        setModalVisible(false);
        setPaxModal('');
      } else {
        Alert.alert('Error', result.message || 'Failed to create booking');
      }
    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert('Error', 'Failed to create booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Validate required fields
    const requiredFields = [];
    if (formData.pickup_location_type === 'manual') {
      requiredFields.push('pickup_subdivision', 'pickup_street', 'pickup_block', 'pickup_lot');
    }
    if (formData.dropoff_location_type === 'manual') {
      requiredFields.push('dropoff_subdivision', 'dropoff_street', 'dropoff_block', 'dropoff_lot');
    }
    requiredFields.push('pax');

    const missingFields = requiredFields.filter(field => !formData[field].trim());

    if (missingFields.length > 0) {
      Alert.alert('Error', `Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }

    // Validate pax is a number
    const paxNum = parseInt(formData.pax);
    if (isNaN(paxNum) || paxNum < 1 || paxNum > 20) {
      Alert.alert('Error', 'Number of passengers must be between 1 and 20');
      return;
    }

    // Construct pickup data
    let pickupLocation, pickupSubId, pickupBlock, pickupLot;
    if (formData.pickup_location_type === 'main_gate') {
      pickupLocation = 'Main Gate, Primera Subdivision';
      pickupSubId = 1;
      pickupBlock = 1;
      pickupLot = 1;
    } else {
      pickupLocation = `${formData.pickup_subdivision}, ${formData.pickup_street}, Block ${formData.pickup_block}, Lot ${formData.pickup_lot}`;
      pickupSubId = formData.pickup_subdivision === 'primera' ? 1 : 2;
      pickupBlock = formData.pickup_block;
      pickupLot = formData.pickup_lot;
    }

    // Construct dropoff data
    let dropoffLocation, dropoffSubId, dropoffBlock, dropoffLot;
    if (formData.dropoff_location_type === 'main_gate') {
      dropoffLocation = 'Main Gate, Primera Subdivision';
      dropoffSubId = 1;
      dropoffBlock = 1;
      dropoffLot = 1;
    } else {
      dropoffLocation = `${formData.dropoff_subdivision}, ${formData.dropoff_street}, Block ${formData.dropoff_block}, Lot ${formData.dropoff_lot}`;
      dropoffSubId = formData.dropoff_subdivision === 'primera' ? 1 : 2;
      dropoffBlock = formData.dropoff_block;
      dropoffLot = formData.dropoff_lot;
    }

    setIsLoading(true);
    try {
      const result = await api.bookRide({
        subdivision_id: pickupSubId,
        block_number: pickupBlock,
        lot_number: pickupLot,
        pickup_location: pickupLocation,
        dropoff_location: dropoffLocation,
        pax: paxNum,
      });

      if (result.success) {
        Alert.alert('Success', 'Booking created successfully!', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
        setShowOthers(false);
        setFormData({
          pickup_location_type: 'manual',
          pickup_subdivision: '',
          pickup_street: '',
          pickup_block: '',
          pickup_lot: '',
          dropoff_location_type: 'manual',
          dropoff_subdivision: '',
          dropoff_street: '',
          dropoff_block: '',
          dropoff_lot: '',
          pax: '',
        });
      } else {
        Alert.alert('Error', result.message || 'Failed to create booking');
      }
    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert('Error', 'Failed to create booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Book a Ride</Text>
          <Text style={styles.subtitle}>Choose your route</Text>
        </View>

        {showOthers ? (
          <View style={styles.form}>
            <TouchableOpacity style={styles.backButton} onPress={() => setShowOthers(false)}>
              <Text style={styles.backButtonText}>← Back to Options</Text>
            </TouchableOpacity>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pickup Location</Text>
              <View style={styles.inputGroup}>
                <View style={styles.locationTypeContainer}>
                  <Text>Location Type:</Text>
                  <Picker
                    selectedValue={formData.pickup_location_type}
                    onValueChange={(value) => handleInputChange('pickup_location_type', value)}
                    style={styles.input}
                    enabled={formData.dropoff_location_type !== 'main_gate'}
                  >
                    <Picker.Item label="Enter Manually" value="manual" />
                    <Picker.Item label="Main Gate" value="main_gate" />
                  </Picker>
                </View>
              </View>
              {formData.pickup_location_type === 'manual' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Subdivision *</Text>
                    <View style={styles.subdivisionContainer}>
                      <TouchableOpacity
                        style={[
                          styles.subdivisionButton,
                          formData.pickup_subdivision === 'primera' && styles.subdivisionButtonSelected,
                        ]}
                        onPress={() => handleInputChange('pickup_subdivision', 'primera')}
                      >
                        <Text style={[
                          styles.subdivisionButtonText,
                          formData.pickup_subdivision === 'primera' && styles.subdivisionButtonTextSelected,
                        ]}>Primera</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.subdivisionButton,
                          formData.pickup_subdivision === 'sonera' && styles.subdivisionButtonSelected,
                        ]}
                        onPress={() => handleInputChange('pickup_subdivision', 'sonera')}
                      >
                        <Text style={[
                          styles.subdivisionButtonText,
                          formData.pickup_subdivision === 'sonera' && styles.subdivisionButtonTextSelected,
                        ]}>Sonera</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Street *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter street"
                      value={formData.pickup_street}
                      onChangeText={(value) => handleInputChange('pickup_street', value)}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Block *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter block"
                      value={formData.pickup_block}
                      onChangeText={(value) => handleInputChange('pickup_block', value)}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Lot *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter lot"
                      value={formData.pickup_lot}
                      onChangeText={(value) => handleInputChange('pickup_lot', value)}
                    />
                  </View>
                </>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Drop-off Location</Text>
              <View style={styles.inputGroup}>
                <View style={styles.locationTypeContainer}>
                  <Text>Location Type:</Text>
                  <Picker
                    selectedValue={formData.dropoff_location_type}
                    onValueChange={(value) => handleInputChange('dropoff_location_type', value)}
                    style={styles.input}
                    enabled={formData.pickup_location_type !== 'main_gate'}
                  >
                    <Picker.Item label="Enter Manually" value="manual" />
                    <Picker.Item label="Main Gate" value="main_gate" />
                  </Picker>
                </View>
              </View>
              {formData.dropoff_location_type === 'manual' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Subdivision *</Text>
                    <View style={styles.subdivisionContainer}>
                      <TouchableOpacity
                        style={[
                          styles.subdivisionButton,
                          formData.dropoff_subdivision === 'primera' && styles.subdivisionButtonSelected,
                        ]}
                        onPress={() => handleInputChange('dropoff_subdivision', 'primera')}
                      >
                        <Text style={[
                          styles.subdivisionButtonText,
                          formData.dropoff_subdivision === 'primera' && styles.subdivisionButtonTextSelected,
                        ]}>Primera</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.subdivisionButton,
                          formData.dropoff_subdivision === 'sonera' && styles.subdivisionButtonSelected,
                        ]}
                        onPress={() => handleInputChange('dropoff_subdivision', 'sonera')}
                      >
                        <Text style={[
                          styles.subdivisionButtonText,
                          formData.dropoff_subdivision === 'sonera' && styles.subdivisionButtonTextSelected,
                        ]}>Sonera</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Street *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter street"
                      value={formData.dropoff_street}
                      onChangeText={(value) => handleInputChange('dropoff_street', value)}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Block *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter block"
                      value={formData.dropoff_block}
                      onChangeText={(value) => handleInputChange('dropoff_block', value)}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Lot *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter lot"
                      value={formData.dropoff_lot}
                      onChangeText={(value) => handleInputChange('dropoff_lot', value)}
                    />
                  </View>
                </>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Number of Passengers *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter number of passengers (1-20)"
                value={formData.pax}
                onChangeText={(value) => handleInputChange('pax', value)}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.submitButton, isLoading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Book Ride</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.optionsContainer}>
            <TouchableOpacity style={styles.optionButton} onPress={() => handleRouteSelect('mainToHome')}>
              <Text style={styles.optionButtonText}>🚪 Main Gate to Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionButton} onPress={() => handleRouteSelect('homeToMain')}>
              <Text style={styles.optionButtonText}>🏠 Home to Main Gate</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionButton} onPress={() => setShowOthers(true)}>
              <Text style={styles.optionButtonText}>📝 Others</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Number of Passengers</Text>
            <View style={styles.paxSelector}>
              {[1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.paxButton,
                    paxModal === num.toString() && styles.paxButtonSelected,
                  ]}
                  onPress={() => setPaxModal(num.toString())}
                >
                  <Text style={[
                    styles.paxButtonText,
                    paxModal === num.toString() && styles.paxButtonTextSelected,
                  ]}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={() => { setModalVisible(false); setPaxModal(''); }}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalSubmitButton]} onPress={handleModalSubmit}>
                <Text style={styles.modalSubmitButtonText}>Book Ride</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  optionsContainer: {
    alignItems: 'center',
  },
  optionButton: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 16,
    width: '80%',
  },
  optionButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  form: {
    flex: 1,
  },
  backButton: {
    marginBottom: 16,
  },
  backButtonText: {
    color: '#3498db',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  subdivisionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  subdivisionButton: {
    flex: 1,
    backgroundColor: '#ecf0f1',
    borderWidth: 1,
    borderColor: '#bdc3c7',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  subdivisionButtonSelected: {
    backgroundColor: '#27ae60',
  },
  subdivisionButtonText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  subdivisionButtonTextSelected: {
    color: '#ffffff',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  submitButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  modalPicker: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    width: '100%',
    marginBottom: 24,
    height: 50,
  },
  paxSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 24,
  },
  paxButton: {
    backgroundColor: '#ecf0f1',
    borderRadius: 25,
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#bdc3c7',
    marginHorizontal: 3,
  },
  paxButtonSelected: {
    backgroundColor: '#3498db',
    borderColor: '#2980b9',
  },
  paxButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
  },
  paxButtonTextSelected: {
    color: '#ffffff',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    backgroundColor: '#ecf0f1',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  modalButtonText: {
    color: '#7f8c8d',
    fontSize: 16,
    fontWeight: '600',
  },
  modalSubmitButton: {
    backgroundColor: '#27ae60',
  },
  modalSubmitButtonText: {
    color: '#ffffff',
  },
});

export default BookingScreen;
