import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../api/auth';
import { storage } from '../utils/storage';
import { normalizeReferralCode } from '../utils/referralCode';

// Both Google entry points and email signup must retain Play install attribution.
const withSignupReferral = async data => {
  const code = normalizeReferralCode(data.referral_code) || normalizeReferralCode(await storage.getPendingReferralCode());
  return code ? {...data, referral_code: code} : data;
};

export const login = createAsyncThunk('auth/login', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.login(data);
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const googleLogin = createAsyncThunk('auth/googleLogin', async (googleData, { rejectWithValue }) => {
  try {
    const res = await authApi.googleAuth(await withSignupReferral(googleData));
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const register = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.register(await withSignupReferral(data));
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const verifyOtp = createAsyncThunk('auth/verifyOtp', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.verifyOtp(data);
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const verifyEmailOtp = createAsyncThunk('auth/verifyEmailOtp', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.verifyEmailOtp(data);
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const resendEmailOtp = createAsyncThunk('auth/resendEmailOtp', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.resendEmailOtp(data);
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const verifySecurityCode = createAsyncThunk('auth/verifySecurityCode', async (data, { rejectWithValue }) => {
  try {
    const res = await authApi.verifySecurityCode(data);
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const loadProfile = createAsyncThunk('auth/loadProfile', async (_, { rejectWithValue }) => {
  try {
    const res = await authApi.getProfile();
    return res.data;
  } catch (e) { return rejectWithValue(e.message); }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try { await authApi.logout(); } catch (e) { /* ignore */ }
  await storage.clearAuth();
  return true;
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: null,
    isLoggedIn: false,
    isOnboarded: false,
    isLoading: false,
    isOtpPending: false,
    isEmailVerificationPending: false,
    isSecurityCodePending: false,
    securityChallengeToken: null,
    pendingEmail: null,
    pendingOtp: null,
    error: null,
  },
  reducers: {
    setOnboarded: (state) => { state.isOnboarded = true; },
    setToken: (state, action) => {
      state.token = action.payload;
      state.isLoggedIn = true;
    },
    clearError: (state) => { state.error = null; },
    clearPendingOtp: (state) => { state.pendingOtp = null; },
    setUser: (state, action) => { state.user = action.payload; },
    clearEmailVerification: (state) => { state.isEmailVerificationPending = false; state.pendingEmail = null; },
    cancelLoginOtp: (state) => {
      state.isOtpPending = false;
      state.pendingOtp = null;
      state.pendingEmail = null;
      state.user = null;
      state.error = null;
    },
    cancelSecurityChallenge: (state) => {
      state.isSecurityCodePending = false;
      state.securityChallengeToken = null;
      state.isOtpPending = false;
      state.pendingOtp = null;
      state.pendingEmail = null;
      state.user = null;
      state.error = null;
    },
    accountDeleted: (state) => {
      state.user = null;
      state.token = null;
      state.isLoggedIn = false;
      state.isOtpPending = false;
      state.isEmailVerificationPending = false;
      state.isSecurityCodePending = false;
      state.securityChallengeToken = null;
      state.pendingEmail = null;
      state.pendingOtp = null;
      state.error = null;
    },
    sessionExpired: (state) => {
      state.user = null;
      state.token = null;
      state.isLoggedIn = false;
      state.isOtpPending = false;
      state.isEmailVerificationPending = false;
      state.isSecurityCodePending = false;
      state.securityChallengeToken = null;
      state.pendingEmail = null;
      state.pendingOtp = null;
      state.error = 'Your session expired. Please sign in again.';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(login.fulfilled, (s, a) => {
        s.isLoading = false;
        s.error = null;
        const d = a.payload.data || a.payload;
        const { token, user, requires_otp } = d;
        if (requires_otp) {
          s.isOtpPending = true;
          s.user = d.user;
          s.pendingEmail = d.user?.email || d.email || null;
          if (d.otp) s.pendingOtp = d.otp;
        }
        else if (token) { s.token = token; s.user = user; s.isLoggedIn = true; storage.setToken(token); storage.setUser(user); }
      })
      .addCase(login.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(googleLogin.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(googleLogin.fulfilled, (s, a) => {
        s.isLoading = false;
        const d = a.payload.data || a.payload;
        if (d.token) {
          s.token = d.token; s.user = d.user; s.isLoggedIn = true;
          storage.setToken(d.token); storage.setUser(d.user);
          storage.clearPendingReferralCode();
        }
      })
      .addCase(googleLogin.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(register.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(register.fulfilled, (s, a) => {
        s.isLoading = false;
        s.error = null;
        s.isOtpPending = false;
        const d = a.payload.data || a.payload;
        if (d.requires_email_verification) {
          s.isEmailVerificationPending = true;
          s.pendingEmail = d.email;
          s.user = d.user;
        } else if (d.token) {
          s.token = d.token; s.user = d.user; s.isLoggedIn = true;
          storage.setToken(d.token); storage.setUser(d.user);
          storage.clearPendingReferralCode();
        }
      })
      .addCase(register.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(verifyOtp.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(verifyOtp.fulfilled, (s, a) => {
        s.isLoading = false;
        const d = a.payload.data || a.payload;
        if (d.token) { s.token = d.token; s.user = d.user; s.isLoggedIn = true; s.isOtpPending = false; storage.setToken(d.token); storage.setUser(d.user); }
      })
      .addCase(verifyOtp.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(verifyEmailOtp.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(verifyEmailOtp.fulfilled, (s, a) => {
        s.isLoading = false;
        const d = a.payload.data || a.payload;
        if (d.token) {
          s.token = d.token; s.user = d.user; s.isLoggedIn = true;
          s.isEmailVerificationPending = false; s.pendingEmail = null;
          storage.setToken(d.token); storage.setUser(d.user);
          storage.clearPendingReferralCode();
        }
      })
      .addCase(verifyEmailOtp.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(resendEmailOtp.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(resendEmailOtp.fulfilled, (s, a) => { 
        s.isLoading = false; 
        const d = a.payload.data || a.payload;
        if (d.otp) s.pendingOtp = d.otp;
      })
      .addCase(resendEmailOtp.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(verifySecurityCode.pending, (s) => { s.isLoading = true; s.error = null; })
      .addCase(verifySecurityCode.fulfilled, (s, a) => {
        s.isLoading = false;
        const d = a.payload.data || a.payload;
        s.token = d.token; s.user = d.user; s.isLoggedIn = true;
        s.isSecurityCodePending = false; s.isOtpPending = false;
        s.securityChallengeToken = null;
        storage.setToken(d.token); storage.setUser(d.user);
      })
      .addCase(verifySecurityCode.rejected, (s, a) => { s.isLoading = false; s.error = a.payload; })

      .addCase(loadProfile.pending, (s) => { s.isLoading = true; })
      .addCase(loadProfile.fulfilled, (s, a) => { const u = a.payload.data?.user || a.payload.user; if (u) { s.user = u; storage.setUser(u); } s.isLoading = false; })
      .addCase(loadProfile.rejected, (s) => { s.isLoading = false; })
      .addCase(logout.fulfilled, (s) => {
        s.user = null; s.token = null; s.isLoggedIn = false;
        s.isOtpPending = false; s.isEmailVerificationPending = false;
        s.isSecurityCodePending = false; s.securityChallengeToken = null; s.pendingEmail = null; s.pendingOtp = null;
      });
  },
});

export const {
  setOnboarded,
  setToken,
  clearError,
  clearPendingOtp,
  setUser,
  clearEmailVerification,
  cancelLoginOtp,
  cancelSecurityChallenge,
  accountDeleted,
  sessionExpired,
} = authSlice.actions;
export default authSlice.reducer;
