import { Button, Card, CardContent, Grid, IconButton, InputAdornment, MenuItem, Stack, TextField, Typography, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { adminApi, masterApi } from '../../../api/services';
import EmptyState from '../../../components/EmptyState/EmptyState';
import { useAuth } from '../../../context/AuthContext';
import { FiEye, FiEdit2, FiTrash2 } from 'react-icons/fi';
import Pagination from '../../../components/Pagination/Pagination';

function Users() {
  const { role: currentUserRole } = useAuth();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const honoRequestId = useRef(0);

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [total, setTotal] = useState(0);

  const getDefaultRoleId = useCallback(() => {
    if (currentUserRole === 'Super Admin') return 5;
    if (currentUserRole === 'HR Head') return 3;
    if (currentUserRole === 'HR Manager') return 2;
    return 1;
  }, [currentUserRole]);

  // Two separate useForm instances
  const { register: registerCreate, handleSubmit: handleSubmitCreate, reset: resetCreate, watch: watchCreate, setValue: setValueCreate } = useForm({
    defaultValues: { RoleID: '', Password: '' }
  });
  const watchedCreate = watchCreate();

  const { register: registerEdit, handleSubmit: handleSubmitEdit, reset: resetEdit, watch: watchEdit } = useForm();
  const watchedEdit = watchEdit();

  const [selectedRoleFilter, setSelectedRoleFilter] = useState('All');

  const handleFetchHonoDetails = useCallback(async (empIdToFetch) => {
    const targetId = String(empIdToFetch || '').trim();
    if (!targetId) {
      toast.warning('Please enter an Employee ID to fetch details');
      return;
    }

    const requestId = ++honoRequestId.current;
    try {
      const res = await adminApi.fetchHonoEmployee(targetId);
      if (requestId === honoRequestId.current && res?.data) {
        const { EmployeeName = '', Email = '', DepartmentName = '' } = res.data;

        setValueCreate('EmployeeName', EmployeeName, { shouldValidate: true, shouldDirty: true });
        setValueCreate('Email', Email, { shouldValidate: true, shouldDirty: true });
        setValueCreate('DepartmentName', DepartmentName, { shouldValidate: true, shouldDirty: true });
      }
    } catch (error) {
      if (requestId === honoRequestId.current) {
        toast.error(error.message || 'Could not fetch employee details from HONO API');
      }
    }
  }, [setValueCreate]);

  // Fetch any non-empty employee code after typing stops, while leaving role
  // and password entirely under the administrator's control.
  useEffect(() => {
    const employeeId = String(watchedCreate.EmployeeID || '').trim();
    honoRequestId.current += 1;

    setValueCreate('EmployeeName', '');
    setValueCreate('Email', '');
    setValueCreate('DepartmentName', '');

    if (!employeeId) return undefined;
    const timer = setTimeout(() => handleFetchHonoDetails(employeeId), 500);
    return () => clearTimeout(timer);
  }, [watchedCreate.EmployeeID, handleFetchHonoDetails, setValueCreate]);

  const loadUsers = useCallback((currentPage = page, filterRoleId = selectedRoleFilter) => {
    const params = { page: currentPage, limit };
    if (filterRoleId && filterRoleId !== 'All') {
      params.roleId = filterRoleId;
    } else if (currentUserRole !== 'Super Admin') {
      params.excludeRoleIds = '1,6';
    }
    adminApi.users(params).then((res) => {
      setUsers((res.data || []).filter((user) => Number(user.RoleID) !== 6));
      if (res.meta) {
        setTotal(res.meta.total || 0);
      }
    });
  }, [page, selectedRoleFilter, limit, currentUserRole]);

  const visibleRoles = currentUserRole === 'Super Admin'
    ? roles
    : currentUserRole === 'HR Head'
      ? roles.filter((r) => r.RoleName === 'HR Manager' || r.RoleName === 'HR Executive')
      : currentUserRole === 'HR Manager'
        ? roles.filter((r) => r.RoleName === 'HR Executive')
        : roles.filter((r) => r.RoleName !== 'Admin');

  const manageableRoleIds = currentUserRole === 'Super Admin'
    ? [1, 2, 3, 5, 6]
    : currentUserRole === 'HR Head'
      ? [2, 3]
      : currentUserRole === 'HR Manager'
        ? [2]
        : [];

  const canManageUser = (user) => manageableRoleIds.includes(Number(user.RoleID));

  const displayRoles = [...visibleRoles];
  if (editingUser) {
    const editingRole = roles.find((r) => r.RoleID === editingUser.RoleID);
    if (editingRole && !displayRoles.some((r) => r.RoleID === editingRole.RoleID)) {
      displayRoles.push(editingRole);
    }
  }

  const handleFilterChange = (val) => {
    setSelectedRoleFilter(val);
    setPage(1);
  };

  const handleEdit = useCallback((u) => {
    setEditingUser(u);
    resetEdit({
      EmployeeID: u.EmployeeID || '',
      EmployeeName: u.EmployeeName || '',
      Email: u.Email || '',
      DepartmentName: u.DepartmentName || '',
      RoleID: u.RoleID || getDefaultRoleId(),
      Password: ''
    });
  }, [resetEdit, getDefaultRoleId]);

  useEffect(() => {
    masterApi.roles().then((r) => {
      const list = r.data || [];
      setRoles(list);
      resetCreate({ RoleID: '', Password: '' });
    });
  }, [resetCreate]);

  useEffect(() => {
    if (location.state?.employee) {
      handleEdit(location.state.employee);
    } else {
      loadUsers(page, selectedRoleFilter);
    }
  }, [location.state, page, selectedRoleFilter, handleEdit, loadUsers]);

  const cancelEdit = () => {
    setEditingUser(null);
    resetEdit({
      EmployeeID: '',
      EmployeeName: '',
      Email: '',
      DepartmentName: '',
      RoleID: getDefaultRoleId(),
      Password: ''
    });
    loadUsers(page);
  };

  const handleConfirmDelete = async (mode) => {
    const employeeId = deletingUser.EmployeeID;
    setDeletingUser(null);
    try {
      await adminApi.deleteUser(employeeId, mode);
      toast.success(mode === 'permanent' ? 'User profile permanently deleted' : 'User deactivated');
      loadUsers(page);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const onCreateSubmit = async (values) => {
    try {
      await adminApi.createUser({ ...values, IsActive: true });
      toast.success('User created successfully');
      resetCreate({
        EmployeeID: '',
        EmployeeName: '',
        Email: '',
        DepartmentName: '',
        RoleID: '',
        Password: ''
      });
      setPage(1);
      loadUsers(1);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const onEditSubmit = async (values) => {
    try {
      await adminApi.createUser({ ...values, IsActive: editingUser.IsActive });
      toast.success('User updated successfully');
      cancelEdit();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const passwordMaskSx = {
    '& input': {
      WebkitTextSecurity: showPassword ? 'none' : 'disc'
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Card>
          <CardContent>
            <Typography className="section-title" mb={2}>
              Create HR/Admin Profile
            </Typography>
            <br></br>
            <form onSubmit={handleSubmitCreate(onCreateSubmit)}>
              <Grid container spacing={2}>
                <Grid size={12}>
                  <TextField 
                    fullWidth 
                    label="Employee ID" 
                    autoComplete="off"
                    slotProps={{ inputLabel: { shrink: true } }}
                    {...registerCreate('EmployeeID', { required: true })} 
                  />
                </Grid>
                <Grid size={12}>
                  <TextField 
                    fullWidth 
                    label="Name" 
                    slotProps={{ inputLabel: { shrink: true } }}
                    {...registerCreate('EmployeeName', { required: true })} 
                  />
                </Grid>
                <Grid size={12}>
                  <TextField 
                    fullWidth 
                    label="Email" 
                    type="email" 
                    autoComplete="off"
                    slotProps={{ inputLabel: { shrink: true } }}
                    {...registerCreate('Email')} 
                  />
                </Grid>
                <Grid size={12}>
                  <TextField 
                    fullWidth 
                    label="Department Name" 
                    slotProps={{ inputLabel: { shrink: true } }}
                    {...registerCreate('DepartmentName')} 
                  />
                </Grid>
                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Role" 
                    InputLabelProps={{ shrink: Boolean(watchedCreate.RoleID) }}
                    {...registerCreate('RoleID', { required: true })}
                  >
                    {visibleRoles.map((role) => (
                      <MenuItem key={role.RoleID} value={role.RoleID}>
                        {role.RoleName}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={12}>
                  <TextField 
                    fullWidth 
                    label="Password" 
                    type="text"
                    autoComplete="new-password"
                    InputLabelProps={{ shrink: Boolean(watchedCreate.Password) }}
                    {...registerCreate('Password')} 
                    sx={passwordMaskSx}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)} onMouseDown={(event) => event.preventDefault()} edge="end">
                            <FiEye />
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                  />
                </Grid>
                <Grid size={12}>
                  <Stack direction="row" spacing={1}>
                    <Button type="submit" variant="contained">
                      Save User
                    </Button>
                  </Stack>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography className="section-title">Active User Profiles</Typography>
              <TextField 
                select 
                size="small" 
                label="Filter by Role" 
                value={selectedRoleFilter}
                onChange={(e) => handleFilterChange(e.target.value)}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="All">All Roles</MenuItem>
                {roles.filter((r) => currentUserRole === 'Super Admin' || !['Employee', 'Admin', 'Super Admin'].includes(r.RoleName)).map((role) => (
                  <MenuItem key={role.RoleID} value={role.RoleID}>
                    {role.RoleName}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            {!users.length ? (
              <EmptyState title="No active user profiles" message="Active HR and admin users will appear here." />
            ) : (
              <Stack spacing={1.5}>
                {users.map((u) => (
                  <Card key={u.EmployeeID} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <div>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {u.EmployeeName} ({u.EmployeeID})
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {u.Email} • {u.DepartmentName || 'HR'}
                        </Typography>
                        <Typography variant="caption" color="error" fontWeight="medium">
                          Role: {u.roleName || 'HR'}
                        </Typography>
                      </div>
                      {canManageUser(u) && (
                        <Stack direction="row" spacing={0.5}>
                          <IconButton size="small" color="primary" onClick={() => handleEdit(u)}>
                            <FiEdit2 />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => setDeletingUser(u)}>
                            <FiTrash2 />
                          </IconButton>
                        </Stack>
                      )}
                    </Stack>
                  </Card>
                ))}

                <Pagination 
                  page={page} 
                  total={total} 
                  limit={limit} 
                  onPageChange={(newPage) => setPage(newPage)} 
                />
              </Stack>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Edit User Dialog */}
      <Dialog open={Boolean(editingUser)} onClose={cancelEdit} fullWidth maxWidth="sm">
        <DialogTitle>Edit User Profile</DialogTitle>
        <form onSubmit={handleSubmitEdit(onEditSubmit)}>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              <TextField 
                disabled 
                fullWidth 
                label="Employee ID" 
                InputLabelProps={{ shrink: true }}
                {...registerEdit('EmployeeID')} 
              />
              <TextField 
                fullWidth 
                label="Name" 
                InputLabelProps={{ shrink: Boolean(watchedEdit.EmployeeName) }}
                {...registerEdit('EmployeeName', { required: true })} 
              />
              <TextField 
                fullWidth 
                label="Email" 
                type="email" 
                InputLabelProps={{ shrink: Boolean(watchedEdit.Email) }}
                {...registerEdit('Email')} 
              />
              <TextField 
                fullWidth 
                label="Department Name" 
                InputLabelProps={{ shrink: Boolean(watchedEdit.DepartmentName) }}
                {...registerEdit('DepartmentName')} 
              />
              <TextField 
                select 
                fullWidth 
                label="Role" 
                InputLabelProps={{ shrink: Boolean(watchedEdit.RoleID) }}
                {...registerEdit('RoleID')}
              >
                {displayRoles.map((role) => (
                  <MenuItem key={role.RoleID} value={role.RoleID}>
                    {role.RoleName}
                  </MenuItem>
                ))}
              </TextField>
              <TextField 
                fullWidth 
                label="Password (leave blank to keep unchanged)" 
                type="text" 
                autoComplete="new-password"
                InputLabelProps={{ shrink: Boolean(watchedEdit.Password) }}
                {...registerEdit('Password')} 
                sx={passwordMaskSx}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)} onMouseDown={(event) => event.preventDefault()} edge="end">
                        <FiEye />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={cancelEdit}>Cancel</Button>
            <Button type="submit" variant="contained">Update User</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deletingUser)} onClose={() => setDeletingUser(null)}>
        <DialogTitle>Deactivate or Delete User Profile?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Choose whether to deactivate this user profile or permanently delete it.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeletingUser(null)}>Cancel</Button>
          <Button color="warning" onClick={() => handleConfirmDelete('deactivate')}>Deactivate</Button>
          <Button color="error" variant="contained" onClick={() => handleConfirmDelete('permanent')}>Delete Permanently</Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
}

export default Users;
