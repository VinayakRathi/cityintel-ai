import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

// Icon Components
const Eye = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const EyeOff = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
  </svg>
);

const Check = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const X = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const AlertCircle = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

function Register() {
  const navigate = useNavigate();
  
  // Form state
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    gender: '',
    dob: '',
    permanentAddress: ''
  });

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Validation state
  const [passwordStrength, setPasswordStrength] = useState({ level: 0, label: '', color: '' });
  const [passwordMatch, setPasswordMatch] = useState(true);
  const [emailAvailable, setEmailAvailable] = useState(null);
  const [phoneAvailable, setPhoneAvailable] = useState(null);
  const [age, setAge] = useState(null);
  
  // Debounce timers
  const [emailCheckTimer, setEmailCheckTimer] = useState(null);
  const [phoneCheckTimer, setPhoneCheckTimer] = useState(null);

  // Calculate age when DOB changes
  useEffect(() => {
    if (formData.dob) {
      const today = new Date();
      const birthDate = new Date(formData.dob);
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        calculatedAge--;
      }
      
      setAge(calculatedAge);
    } else {
      setAge(null);
    }
  }, [formData.dob]);

  // Check password strength
  useEffect(() => {
    if (formData.password) {
      const strength = calculatePasswordStrength(formData.password);
      setPasswordStrength(strength);
    } else {
      setPasswordStrength({ level: 0, label: '', color: '' });
    }
  }, [formData.password]);

  // Check password match
  useEffect(() => {
    if (formData.confirmPassword) {
      setPasswordMatch(formData.password === formData.confirmPassword);
    } else {
      setPasswordMatch(true);
    }
  }, [formData.password, formData.confirmPassword]);

  // Check email availability with debounce
  useEffect(() => {
    if (formData.email && formData.email.includes('@')) {
      if (emailCheckTimer) clearTimeout(emailCheckTimer);
      
      const timer = setTimeout(() => {
        checkEmailAvailability(formData.email);
      }, 500);
      
      setEmailCheckTimer(timer);
    } else {
      setEmailAvailable(null);
    }
  }, [formData.email]);

  // Check phone availability with debounce
  useEffect(() => {
    if (formData.phone && formData.phone.length >= 10) {
      if (phoneCheckTimer) clearTimeout(phoneCheckTimer);
      
      const timer = setTimeout(() => {
        checkPhoneAvailability(formData.phone);
      }, 500);
      
      setPhoneCheckTimer(timer);
    } else {
      setPhoneAvailable(null);
    }
  }, [formData.phone]);

  const calculatePasswordStrength = (password) => {
    let strength = 0;
    const checks = {
      length: password.length >= 8,
      longLength: password.length >= 10,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };

    // Weak (Red) - Less than 8 characters
    if (!checks.length) {
      return { level: 1, label: 'Weak', color: 'bg-red-500' };
    }

    // Medium (Yellow) - 8+ chars, number, special
    if (checks.length && checks.number && checks.special) {
      strength = 2;
    }

    // Strong (Green) - 10+ chars, upper, lower, number, special
    if (checks.longLength && checks.uppercase && checks.lowercase && checks.number && checks.special) {
      strength = 3;
    }

    const labels = ['', 'Weak', 'Medium', 'Strong'];
    const colors = ['', 'bg-red-500', 'bg-yellow-500', 'bg-green-500'];

    return { level: strength, label: labels[strength], color: colors[strength] };
  };

  const checkEmailAvailability = async (email) => {
    try {
      const response = await axios.post(`${API_URL}/registration/check-availability`, { email });
      setEmailAvailable(response.data.emailAvailable);
    } catch (error) {
      console.error('Error checking email:', error);
    }
  };

  const checkPhoneAvailability = async (phone) => {
    try {
      const response = await axios.post(`${API_URL}/registration/check-availability`, { phone });
      setPhoneAvailable(response.data.phoneAvailable);
    } catch (error) {
      console.error('Error checking phone:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.fullName.trim()) {
      setError('Full name is required');
      return false;
    }

    if (!formData.email || !formData.email.includes('@')) {
      setError('Valid email is required');
      return false;
    }

    if (emailAvailable === false) {
      setError('Email already registered');
      return false;
    }

    if (!formData.phone || formData.phone.length < 10) {
      setError('Valid phone number is required');
      return false;
    }

    if (phoneAvailable === false) {
      setError('Phone number already registered');
      return false;
    }

    if (passwordStrength.level < 2) {
      setError('Password is too weak. Use at least 8 characters with numbers and special characters.');
      return false;
    }

    if (!passwordMatch) {
      setError('Passwords do not match');
      return false;
    }

    if (!formData.gender) {
      setError('Gender is required');
      return false;
    }

    if (!formData.dob) {
      setError('Date of birth is required');
      return false;
    }

    if (age < 18) {
      setError('You must be at least 18 years old to register');
      return false;
    }

    if (!formData.permanentAddress.trim()) {
      setError('Permanent address is required');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/registration/register`, formData);
      
      // Store token and user data
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      // Navigate directly to dashboard
      navigate('/dashboard');
      
    } catch (error) {
      console.error('Registration error:', error);
      setError(error.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
      {/* Animated Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      {/* Glowing Blobs */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      <div className="relative z-20 max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent mb-2">Create Account</h1>
          <p className="text-gray-300">Join Smart City Portal</p>
        </div>

        {/* Registration Form */}
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl shadow-2xl shadow-cyan-500/10 p-8 border border-white/10">
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border-2 border-red-500 rounded-xl text-red-100 flex items-start gap-3 backdrop-blur-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                placeholder="Enter your full name"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Email <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  placeholder="your.email@example.com"
                />
                {emailAvailable !== null && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {emailAvailable ? (
                      <Check className="w-5 h-5 text-green-400" />
                    ) : (
                      <X className="w-5 h-5 text-red-400" />
                    )}
                  </div>
                )}
              </div>
              {emailAvailable === false && (
                <p className="text-red-400 text-xs mt-1">Email already registered</p>
              )}
              {emailAvailable === true && (
                <p className="text-green-400 text-xs mt-1">Email available</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Phone Number <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  pattern="[0-9]{10}"
                  maxLength="10"
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  placeholder="10-digit mobile number"
                />
                {phoneAvailable !== null && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {phoneAvailable ? (
                      <Check className="w-5 h-5 text-green-400" />
                    ) : (
                      <X className="w-5 h-5 text-red-400" />
                    )}
                  </div>
                )}
              </div>
              {phoneAvailable === false && (
                <p className="text-red-400 text-xs mt-1">Phone number already registered</p>
              )}
              {phoneAvailable === true && (
                <p className="text-green-400 text-xs mt-1">Phone available</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 pr-12 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  placeholder="Create a strong password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              
              {/* Password Strength Meter */}
              {formData.password && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                        style={{ width: `${(passwordStrength.level / 3) * 100}%` }}
                      />
                    </div>
                    <span className={`text-xs font-semibold ${
                      passwordStrength.level === 1 ? 'text-red-400' :
                      passwordStrength.level === 2 ? 'text-yellow-400' :
                      'text-green-400'
                    }`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">
                    Use 10+ characters with uppercase, lowercase, numbers & special characters
                  </p>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Confirm Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 pr-12 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  placeholder="Re-enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {formData.confirmPassword && !passwordMatch && (
                <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                  <X className="w-4 h-4" />
                  Passwords do not match
                </p>
              )}
              {formData.confirmPassword && passwordMatch && (
                <p className="text-green-400 text-xs mt-1 flex items-center gap-1">
                  <Check className="w-4 h-4" />
                  Passwords match
                </p>
              )}
            </div>

            {/* Gender */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Gender <span className="text-red-400">*</span>
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
              >
                <option value=""class="text-black">Select Gender</option>
                <option value="male" class="text-black">Male</option>
                <option value="female" class="text-black">Female</option>
                <option value="other" class="text-black">Other</option>
              </select>
            </div>

            {/* Date of Birth & Age */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Date of Birth <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  required
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Age (Auto-calculated)
                </label>
                <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white flex items-center backdrop-blur-sm">
                  {age !== null ? (
                    <span className="text-lg font-semibold">{age} years</span>
                  ) : (
                    <span className="text-gray-400">Select DOB</span>
                  )}
                </div>
              </div>
            </div>

            {/* Permanent Address */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Permanent Address <span className="text-red-400">*</span>
              </label>
              <textarea
                name="permanentAddress"
                value={formData.permanentAddress}
                onChange={handleChange}
                required
                rows="3"
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition resize-none"
                placeholder="Enter your complete address"
              />
            </div>

          
            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || emailAvailable === false || phoneAvailable === false || !passwordMatch || passwordStrength.level < 2}
              className="w-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-white py-4 rounded-xl hover:scale-105 transition-all font-bold text-lg shadow-lg shadow-cyan-500/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending OTP...
                </>
              ) : (
                'Register Now'
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-gray-300">
              Already have an account?{' '}
              <button
                onClick={() => navigate('/login')}
                className="text-cyan-400 hover:text-cyan-300 font-semibold underline transition"
              >
                Login here
              </button>
            </p>
          </div>

          <div className="mt-4 text-center">
            <button
              onClick={() => navigate('/')}
              className="text-gray-400 hover:text-gray-300 text-sm transition"
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
