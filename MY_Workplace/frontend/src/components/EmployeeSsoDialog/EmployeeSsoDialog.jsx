import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { authApi } from '../../api/services';

const STATUS_LABELS = {
  PENDING_EMAIL_VERIFICATION: 'Pending official email verification',
  PENDING_MANAGER_APPROVAL: 'Pending Functional Manager approval',
  APPROVED: 'Approved — ready to set password',
  REJECTED: 'Request was rejected',
  NO_ACTIVE_REQUEST: 'No active request found',
  COMPLETED: 'Password updated successfully'
};

function EmployeeSsoDialog({ open, onClose, initialType = 'REGISTER', initialEmployeeId = '' }) {
  const [requestType, setRequestType] = useState(initialType);
  const [tab, setTab] = useState(0); // 0 = Start Request, 1 = Resume & Set Password
  const [employeeId, setEmployeeId] = useState(initialEmployeeId);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [createdRequest, setCreatedRequest] = useState(null);
  const [resumeResult, setResumeResult] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setRequestType(initialType);
    setEmployeeId(initialEmployeeId);
    setDateOfBirth('');
    setLookupResult(null);
    setCreatedRequest(null);
    setResumeResult(null);
    setNewPassword('');
    setConfirmPassword('');
    setErrorMsg('');
    setTab(0);
  }, [open, initialType, initialEmployeeId]);

  const cleanEmpId = employeeId.trim();
  const isValidEmpId = /^\d{1,20}$/.test(cleanEmpId);
  const canLookup = /^\d{5,20}$/.test(cleanEmpId);
  const isRegistration = requestType === 'REGISTER';

  const handleEmployeeIdChange = (event) => {
    const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, 20);
    setEmployeeId(digitsOnly);
    setLookupResult(null);
    setCreatedRequest(null);
    setResumeResult(null);
    setErrorMsg('');
  };

  const handleLookup = async () => {
    if (!canLookup) {
      setErrorMsg('Enter at least 5 digits of your Employee ID to look up HR details.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    setCreatedRequest(null);
    try {
      const res = await authApi.ssoLookup({ employeeId: cleanEmpId, requestType });
      setLookupResult(res.data || null);
    } catch (error) {
      setLookupResult(null);
      setErrorMsg(error.message || 'Employee lookup failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRequest = async () => {
    if (!isValidEmpId) {
      setErrorMsg('Enter a valid Employee ID (1–20 digits).');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await authApi.ssoCreateRequest({ employeeId: cleanEmpId, requestType });
      const data = res.data || {};
      setCreatedRequest(data);
      toast.success(
        data.mode === 'OFFICIAL_EMAIL'
          ? 'Verification email sent to your official @lloyds.in address.'
          : 'Approval request sent to your Functional Manager.'
      );
    } catch (error) {
      setErrorMsg(error.message || 'Failed to submit request.');
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async () => {
    if (!isValidEmpId) {
      setErrorMsg('Enter a valid Employee ID (1–20 digits).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      setErrorMsg('Enter your Date of Birth in YYYY-MM-DD format.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const res = isRegistration
        ? await authApi.ssoResumeRegistration({ employeeId: cleanEmpId, dateOfBirth })
        : await authApi.ssoResumePasswordReset({ employeeId: cleanEmpId, dateOfBirth });
      setResumeResult(res.data || null);
    } catch (error) {
      setResumeResult(null);
      setErrorMsg(error.message || 'Unable to check request status.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async (type) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const payload = { employeeId: cleanEmpId, dateOfBirth };
      const res = isRegistration
        ? type === 'verification'
          ? await authApi.ssoResendRegistrationVerification(payload)
          : await authApi.ssoResendRegistrationPending(payload)
        : type === 'verification'
          ? await authApi.ssoResendPasswordResetVerification(payload)
          : await authApi.ssoResendPasswordResetPending(payload);
      toast.success(
        type === 'verification'
          ? 'Verification email resent successfully.'
          : 'Functional Manager approval email resent successfully.'
      );
      if (res.data?.status) {
        setResumeResult((prev) => ({ ...(prev || {}), status: res.data.status }));
      }
    } catch (error) {
      setErrorMsg(error.message || 'Failed to resend email.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePassword = async () => {
    const token = resumeResult?.passwordSetupToken;
    if (!token) {
      setErrorMsg('Password setup token is missing. Please check status again.');
      return;
    }
    if (newPassword.length < 12) {
      setErrorMsg('Password must contain at least 12 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      await authApi.ssoCompletePassword({ token, password: newPassword });
      toast.success(
        isRegistration
          ? 'Account created! You can now sign in with your Employee ID and password.'
          : 'Password reset complete! You can now sign in.'
      );
      onClose();
    } catch (error) {
      setErrorMsg(error.message || 'Failed to set password.');
    } finally {
      setBusy(false);
    }
  };

  const activeRequestStatus = lookupResult?.currentRequest?.status;
  const hasActiveRequest = activeRequestStatus && activeRequestStatus !== 'NO_ACTIVE_REQUEST';
  const passwordAdornment = (visible, toggle) => ({
    input: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={toggle}
            onMouseDown={(event) => event.preventDefault()}
            edge="end"
          >
            {visible ? <FiEyeOff /> : <FiEye />}
          </IconButton>
        </InputAdornment>
      )
    }
  });

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {isRegistration ? 'Employee Registration (SSO)' : 'Reset Employee Password (SSO)'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={0.5}>
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant={isRegistration ? 'contained' : 'outlined'}
              onClick={() => {
                setRequestType('REGISTER');
                setLookupResult(null);
                setCreatedRequest(null);
                setResumeResult(null);
                setErrorMsg('');
              }}
              disabled={busy}
            >
              Register
            </Button>
            <Button
              size="small"
              variant={!isRegistration ? 'contained' : 'outlined'}
              onClick={() => {
                setRequestType('PASSWORD_RESET');
                setLookupResult(null);
                setCreatedRequest(null);
                setResumeResult(null);
                setErrorMsg('');
              }}
              disabled={busy}
            >
              Forgot Password
            </Button>
          </Stack>

          <Tabs
            value={tab}
            onChange={(_, value) => {
              setTab(value);
              setErrorMsg('');
            }}
          >
            <Tab label="1. Submit Request" />
            <Tab label="2. Resume & Set Password" />
          </Tabs>

          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          <TextField
            label="Employee ID"
            value={employeeId}
            onChange={handleEmployeeIdChange}
            placeholder="e.g. 71005839"
            fullWidth
            disabled={busy}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 20 } }}
          />

          {tab === 0 ? (
            <Stack spacing={2}>
              <Button variant="outlined" onClick={handleLookup} disabled={busy || !canLookup}>
                {busy ? 'Looking up...' : 'Verify Employee ID'}
              </Button>

              {lookupResult && (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.default'
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    {lookupResult.fullName} ({lookupResult.employeeId})
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Department: {lookupResult.department || '—'} | Grade: {lookupResult.grade || '—'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Designation: {lookupResult.designation || '—'} | Location: {lookupResult.location || '—'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mt={0.5}>
                    Verification route:{' '}
                    <strong>
                      {lookupResult.verificationMode === 'OFFICIAL_EMAIL'
                        ? `Official Email (${lookupResult.officeEmail || '@lloyds.in'})`
                        : 'Functional Manager Approval'}
                    </strong>
                  </Typography>
                  {hasActiveRequest && (
                    <Alert severity="info" sx={{ mt: 1.5 }}>
                      Existing request: {STATUS_LABELS[activeRequestStatus] || activeRequestStatus}. Use the &quot;Resume &amp; Set Password&quot; tab to continue.
                    </Alert>
                  )}
                </Box>
              )}

              {createdRequest && (
                <Alert severity="success">
                  Request submitted ({STATUS_LABELS[createdRequest.status] || createdRequest.status}). After{' '}
                  {createdRequest.mode === 'OFFICIAL_EMAIL' ? 'verifying your email' : 'Functional Manager approval'},
                  switch to &quot;Resume &amp; Set Password&quot; with your Employee ID and Date of Birth.
                </Alert>
              )}

              {lookupResult && !createdRequest && (
                <Button variant="contained" onClick={handleCreateRequest} disabled={busy}>
                  {busy
                    ? 'Submitting...'
                    : isRegistration
                      ? 'Submit Registration Request'
                      : 'Submit Password Reset Request'}
                </Button>
              )}
            </Stack>
          ) : (
            <Stack spacing={2}>
              <TextField
                label="Date of Birth"
                type="date"
                value={dateOfBirth}
                onChange={(event) => {
                  setDateOfBirth(event.target.value);
                  setResumeResult(null);
                  setErrorMsg('');
                }}
                fullWidth
                disabled={busy}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <Button variant="outlined" onClick={handleResume} disabled={busy || !isValidEmpId || !dateOfBirth}>
                {busy ? 'Checking status...' : 'Check Status'}
              </Button>

              {resumeResult && resumeResult.status !== 'APPROVED' && (
                <Alert severity={resumeResult.status === 'REJECTED' ? 'error' : 'info'}>
                  <Stack spacing={1}>
                    <Typography variant="body2">
                      Status: <strong>{STATUS_LABELS[resumeResult.status] || resumeResult.status}</strong>
                    </Typography>
                    {resumeResult.status === 'PENDING_EMAIL_VERIFICATION' && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleResend('verification')}
                        disabled={busy}
                      >
                        Resend Verification Email
                      </Button>
                    )}
                    {resumeResult.status === 'PENDING_MANAGER_APPROVAL' && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleResend('pending')}
                        disabled={busy}
                      >
                        Resend Manager Approval Email
                      </Button>
                    )}
                  </Stack>
                </Alert>
              )}

              {resumeResult?.status === 'APPROVED' && (
                <Stack spacing={2}>
                  <Alert severity="success">
                    Approved for {resumeResult.employee?.fullName || cleanEmpId}. Set a password (minimum 12 characters).
                  </Alert>
                  <TextField
                    label="New Password (min 12 characters)"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    fullWidth
                    disabled={busy}
                    slotProps={passwordAdornment(showPassword, () => setShowPassword((value) => !value))}
                  />
                  <TextField
                    label="Confirm Password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    fullWidth
                    disabled={busy}
                    slotProps={passwordAdornment(showConfirmPassword, () => setShowConfirmPassword((value) => !value))}
                  />
                  <Button variant="contained" onClick={handleCompletePassword} disabled={busy}>
                    {busy ? 'Saving...' : 'Set Password'}
                  </Button>
                </Stack>
              )}
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default EmployeeSsoDialog;
