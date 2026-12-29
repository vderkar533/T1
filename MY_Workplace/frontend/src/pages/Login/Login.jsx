import { Box, Button, Card, CardContent, Stack, TextField, Typography, IconButton, InputAdornment, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLock, FiEye, FiEyeOff, FiSun, FiMoon } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/services';
import EmployeeSsoDialog from '../../components/EmployeeSsoDialog/EmployeeSsoDialog';
import styles from './Login.module.css';

function Login() {
  const { register, handleSubmit, getValues } = useForm();
  const [mode, setMode] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [theme, setTheme] = useState('dark');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  // Employee SSO registration / password reset workflow state
  const [showEmployeeSsoDialog, setShowEmployeeSsoDialog] = useState(false);
  const [employeeSsoType, setEmployeeSsoType] = useState('REGISTER');

  // HR Reset password state
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);

  const onSubmit = async (values) => {
    try {
      if (mode === 'sso') {
        const identifier = String(values.employeeId || '').trim();
        const isEmployeeId = /^\d{1,20}$/.test(identifier);
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
        if (!isEmployeeId && !isEmail) {
          toast.error('Please enter a valid Employee ID (1 to 20 digits) or Email.');
          return;
        }
        const payload = isEmployeeId
          ? { employeeId: identifier, password: values.password }
          : { email: identifier, password: values.password };
        await login(payload, 'sso');
      } else {
        await login({ email: values.email, password: values.password }, 'profile');
      }
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const openEmployeeSsoDialog = (type) => {
    setEmployeeSsoType(type);
    setShowEmployeeSsoDialog(true);
  };

  const handleForgotPasswordClick = async () => {
    const enteredIdentifier = getValues('email');
    if (!enteredIdentifier) {
      toast.error('Please enter your Email or Employee ID first to reset your password.');
      return;
    }

    setResetEmail(enteredIdentifier);
    setResetCode('');
    setNewPassword('');
    setResetLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: enteredIdentifier });
      toast.success(res.data?.message || 'Verification code sent to your registered email.');
      setResetStep(2);
      setShowResetDialog(true);
    } catch (error) {
      toast.error(error.message || 'Failed to send verification code.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleSendCode = async () => {
    if (!resetEmail) {
      toast.error('Email is required');
      return;
    }
    setResetLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: resetEmail });
      toast.success(res.data?.message || 'Verification code sent to your email.');
      setResetStep(2);
    } catch (error) {
      toast.error(error.message || 'Failed to send verification code.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetCode || !newPassword) {
      toast.error('Verification code and new password are required');
      return;
    }
    setResetLoading(true);
    try {
      const res = await authApi.resetPassword({
        email: resetEmail,
        code: resetCode,
        newPassword: newPassword
      });
      toast.success(res.data?.message || 'Password reset successfully!');
      setShowResetDialog(false);
    } catch (error) {
      toast.error(error.message || 'Failed to reset password.');
    } finally {
      setResetLoading(false);
    }
  };

  const getPasswordAdornment = (isVisible, toggleVisibility) => ({
    input: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton
            aria-label={isVisible ? 'Hide password' : 'Show password'}
            onClick={toggleVisibility}
            onMouseDown={(event) => event.preventDefault()}
            edge="end"
          >
            {isVisible ? <FiEyeOff /> : <FiEye />}
          </IconButton>
        </InputAdornment>
      )
    }
  });

  return (
    <Box className={`${styles.page} ${theme === 'light' ? styles.light : styles.dark}`}>
      <IconButton
        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          color: theme === 'light' ? '#0f172a' : '#ffffff',
          bgcolor: theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)',
          zIndex: 10,
          '&:hover': {
            bgcolor: theme === 'light' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'
          }
        }}
      >
        {theme === 'light' ? <FiMoon /> : <FiSun />}
      </IconButton>
      <div className={styles.wrap}>
        <section className={styles.panel}>
          <img className={styles.logo} src="/my_workplace_simple_logo.svg" alt="MY WORKPLACE" />
          <Typography variant="h1" sx={{ fontWeight: 800, letterSpacing: '0.5px' }}>MY WORKPLACE</Typography>
          <br></br>
          <Typography mt={1.5} sx={{ lineHeight: 1.6 }}>
            Centralized employee service desk for Payroll, Leave, Benefits, Compliance, HR Administration, and employee relations.
          </Typography>
          <br></br>
          <Stack direction="row" spacing={1} mt={3} sx={{ flexWrap: 'wrap' }}>
            {['SLA Tracking', 'Workflow Routing', 'CSAT', 'Knowledge Base'].map((item) => <span className={styles.pill} key={item}>{item}</span>)}
          </Stack>
        </section>

        <section className={styles.signinPanel}>
          <Card className={styles.card}>
            <CardContent sx={{ p: 0 }}>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>Sign in</Typography>
              <br></br>
              <Typography variant="body2" color="text.secondary" mt={2} mb={3}>
                Use {mode === 'sso' ? 'your Employee ID or email and LMEL SSO password.' : 'HR credentials for HR Executive, HR Manager, or HR Head.'}
              </Typography>
              <br></br>
              <Stack direction="row" spacing={1} mb={3}>
                <Button
                  variant={mode === 'profile' ? 'contained' : 'outlined'}
                  onClick={() => setMode('profile')}
                  startIcon={<FiLock />}
                >
                  HR Login
                </Button>
              </Stack>
              <br></br>
              <form onSubmit={handleSubmit(onSubmit)}>
                <Stack spacing={2}>
                  {mode === 'sso' ? (
                    <>
                      <TextField
                        label="Employee ID or Email"
                        type="text"
                        placeholder="e.g. 71005839 or name@lloyds.in"
                        {...register('employeeId', { required: true })}
                      />
                      <TextField
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        {...register('password', { required: true })}
                        slotProps={getPasswordAdornment(showPassword, () => setShowPassword((value) => !value))}
                      />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mt: -0.5 }}>
                        <Typography
                          onClick={() => openEmployeeSsoDialog('REGISTER')}
                          sx={{ cursor: 'pointer', fontSize: '0.85rem', color: 'primary.main', fontWeight: 600 }}
                        >
                          New User? Register
                        </Typography>
                        <Typography
                          onClick={() => openEmployeeSsoDialog('PASSWORD_RESET')}
                          sx={{ cursor: 'pointer', fontSize: '0.85rem', color: 'primary.main', fontWeight: 600 }}
                        >
                          Forgot Password?
                        </Typography>
                      </Box>
                    </>
                  ) : (
                    <>
                      <TextField
                        label="Email Id"
                        type="text"
                        placeholder="e.g. superadmin@lmel.com or 71005839"
                        {...register('email', { required: true })}
                      />
                      <TextField
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        {...register('password', { required: true })}
                        slotProps={getPasswordAdornment(showPassword, () => setShowPassword((value) => !value))}
                      />
                      <Typography
                        onClick={handleForgotPasswordClick}
                        sx={{ cursor: 'pointer', fontSize: '0.85rem', color: 'primary.main', alignSelf: 'flex-end', mt: -1 }}
                      >
                        Forgot Password?
                      </Typography>
                    </>
                  )}
                  <Button type="submit" variant="contained" size="large" sx={{ mt: 1 }} disabled={loading}>
                    Login
                  </Button>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </section>
      </div>

      <EmployeeSsoDialog
        open={showEmployeeSsoDialog}
        onClose={() => setShowEmployeeSsoDialog(false)}
        initialType={employeeSsoType}
        initialEmployeeId={String(getValues('employeeId') || '').replace(/\D/g, '').slice(0, 20)}
      />

      <Dialog open={showResetDialog} onClose={() => !resetLoading && setShowResetDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Forgot Password</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {resetStep === 1 ? (
              <>
                <Typography variant="body2" color="text.secondary">
                  Enter your email address to receive a password reset verification code.
                </Typography>
                <TextField
                  label="Email Address"
                  type="email"
                  fullWidth
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  disabled={resetLoading}
                />
              </>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary">
                  A verification code has been sent to <strong>{resetEmail}</strong>. Please enter the code and set your new password.
                </Typography>
                <TextField
                  label="Verification Code"
                  type="text"
                  fullWidth
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  disabled={resetLoading}
                  inputProps={{ maxLength: 6 }}
                />
                <TextField
                  label="New Password"
                  type={showResetPassword ? 'text' : 'password'}
                  fullWidth
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={resetLoading}
                  slotProps={getPasswordAdornment(showResetPassword, () => setShowResetPassword((value) => !value))}
                />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResetDialog(false)} disabled={resetLoading}>Cancel</Button>
          {resetStep === 1 ? (
            <Button onClick={handleSendCode} variant="contained" disabled={resetLoading}>
              {resetLoading ? 'Sending...' : 'Send Code'}
            </Button>
          ) : (
            <Button onClick={handleResetPassword} variant="contained" disabled={resetLoading}>
              {resetLoading ? 'Resetting...' : 'Reset Password'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Login;
