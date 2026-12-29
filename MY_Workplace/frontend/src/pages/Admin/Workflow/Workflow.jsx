import { 
  Accordion, AccordionDetails, AccordionSummary, Button, Card, CardContent, 
  Checkbox, Chip, FormControl, Grid, IconButton, InputLabel, ListItemText, 
  MenuItem, OutlinedInput, Select, Stack, Switch, TextField, Typography 
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { adminApi, masterApi } from '../../../api/services';
import { FiChevronDown, FiEdit2, FiTrash2 } from 'react-icons/fi';

function Workflow() {
  const { register, handleSubmit, watch, setValue, reset } = useForm({
    defaultValues: { 
      assignedRoleId: 2, 
      escalationRoleId: 3, 
      escalationRoleId2: "", 
      isActive: true, 
      assignedEmployeeId: "", 
      escalationEmployeeId: "", 
      escalationEmployeeId2: "", 
      isApprovalRequired: false,
      autoAllocateAll: true
    }
  });

  const [masters, setMasters] = useState({ categories: [], subCategories: [], roles: [] });
  const [allUsers, setAllUsers] = useState([]);
  const [selectedSubCategoryIds, setSelectedSubCategoryIds] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [editingWorkflow, setEditingWorkflow] = useState(null);
  
  const categoryId = watch('categoryId');
  const assignedRoleId = watch('assignedRoleId');
  const escalationRoleId = watch('escalationRoleId');
  const escalationRoleId2 = watch('escalationRoleId2');
  const autoAllocateAll = watch('autoAllocateAll');

  const loadWorkflows = () => {
    adminApi.workflows().then((res) => {
      setWorkflows(res.data || []);
    });
  };

  useEffect(() => {
    Promise.all([
      masterApi.categories(),
      masterApi.roles(),
      adminApi.users({ limit: 500, excludeRoleIds: '1,6' })
    ]).then(([categories, roles, usersRes]) => {
      setMasters((m) => ({ ...m, categories: categories.data || [], roles: roles.data || [] }));
      setAllUsers(usersRes.data || []);
    });
    loadWorkflows();
  }, []);

  useEffect(() => {
    if (categoryId) {
      masterApi.subCategories(categoryId).then((res) => {
        setMasters((m) => ({ ...m, subCategories: res.data || [] }));
      });
      setSelectedSubCategoryIds([]);
    } else {
      setMasters((m) => ({ ...m, subCategories: [] }));
      setSelectedSubCategoryIds([]);
    }
  }, [categoryId]);

  const onSubmit = async (values) => {
    if (!selectedSubCategoryIds || selectedSubCategoryIds.length === 0) {
      toast.warning('Please select at least one subcategory');
      return;
    }

    try {
      await adminApi.workflow({
        ...values,
        subCategoryIds: selectedSubCategoryIds,
        subCategoryId: selectedSubCategoryIds[0],
        assignedEmployeeId: values.autoAllocateAll ? null : (values.assignedEmployeeId || null),
        escalationEmployeeId: values.autoAllocateAll ? null : (values.escalationEmployeeId || null),
        escalationRoleId2: values.escalationRoleId2 || null,
        escalationEmployeeId2: values.autoAllocateAll ? null : (values.escalationEmployeeId2 || null),
        isApprovalRequired: Boolean(values.isApprovalRequired),
        isActive: true
      });
      
      toast.success(editingWorkflow ? 'Workflow updated successfully' : `Workflow saved for ${selectedSubCategoryIds.length} subcategory(ies)`);
      setEditingWorkflow(null);
      setSelectedSubCategoryIds([]);
      reset({
        categoryId: '',
        assignedRoleId: 2,
        assignedEmployeeId: '',
        escalationRoleId: 3,
        escalationEmployeeId: '',
        escalationRoleId2: '',
        escalationEmployeeId2: '',
        isApprovalRequired: false,
        autoAllocateAll: true
      });
      loadWorkflows();
    } catch (error) {
      toast.error(error.message || 'Failed to save workflow');
    }
  };

  const handleEdit = async (w) => {
    try {
      setEditingWorkflow(w);
      // Set the category first so its category-change effect finishes clearing
      // old selections before this workflow's subcategory is restored.
      setValue('categoryId', w.CategoryID);
      const subRes = await masterApi.subCategories(w.CategoryID);
      setMasters((m) => ({ ...m, subCategories: subRes.data || [] }));
      setSelectedSubCategoryIds([w.SubCategoryID]);

      setValue('assignedRoleId', w.AssignedRoleID);
      setValue('assignedEmployeeId', w.AssignedEmployeeID || '');
      setValue('escalationRoleId', w.EscalationRoleID);
      setValue('escalationEmployeeId', w.EscalationEmployeeID || '');
      setValue('escalationRoleId2', w.EscalationRoleID2 || '');
      setValue('escalationEmployeeId2', w.EscalationEmployeeID2 || '');
      setValue('isApprovalRequired', Boolean(w.IsApprovalRequired));
      setValue('autoAllocateAll', !w.AssignedEmployeeID && !w.EscalationEmployeeID && !w.EscalationEmployeeID2);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load workflow details for editing');
    }
  };

  const cancelEdit = () => {
    setEditingWorkflow(null);
    setSelectedSubCategoryIds([]);
    reset({
      categoryId: '', assignedRoleId: 2, assignedEmployeeId: '',
      escalationRoleId: 3, escalationEmployeeId: '', escalationRoleId2: '',
      escalationEmployeeId2: '', isApprovalRequired: false, autoAllocateAll: true
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this workflow mapping?')) return;
    try {
      await adminApi.deleteWorkflow(id);
      toast.success('Workflow mapping deleted');
      if (editingWorkflow?.WorkflowID === id) cancelEdit();
      loadWorkflows();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const visibleRoles = masters.roles.filter((r) => 
    r.RoleName === 'HR Head' || r.RoleName === 'HR Manager' || r.RoleName === 'HR Executive'
  );
  const usersForRole = (roleId) => allUsers.filter((user) => Number(user.RoleID) === Number(roleId));

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Card>
          <CardContent>
            <Typography className="section-title" mb={2}>Workflow Assignment</Typography>
            <form onSubmit={handleSubmit(onSubmit)}>
              <Grid container spacing={2}>
                <Grid size={12}>
                  <Stack direction="row" alignItems="center">
                    <Switch
                      checked={Boolean(autoAllocateAll)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setValue('autoAllocateAll', checked);
                        if (checked) {
                          setValue('assignedEmployeeId', '');
                          setValue('escalationEmployeeId', '');
                          setValue('escalationEmployeeId2', '');
                        }
                      }}
                    />
                    <Typography>Auto-allocate all workflow levels</Typography>
                  </Stack>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Category" 
                    disabled={Boolean(editingWorkflow)}
                    value={watch('categoryId') || ''} 
                    {...register('categoryId', { required: true })}
                  >
                    {masters.categories.map((c) => (
                      <MenuItem key={c.CategoryID} value={c.CategoryID}>{c.CategoryName}</MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <FormControl fullWidth>
                    <InputLabel id="subcategory-multi-label">Subcategory</InputLabel>
                    <Select
                      labelId="subcategory-multi-label"
                      multiple
                      value={selectedSubCategoryIds}
                      disabled={Boolean(editingWorkflow) || !masters.subCategories.length}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value.includes('all')) {
                          if (selectedSubCategoryIds.length === masters.subCategories.length) {
                            setSelectedSubCategoryIds([]);
                          } else {
                            setSelectedSubCategoryIds(masters.subCategories.map((s) => s.SubCategoryID));
                          }
                        } else {
                          setSelectedSubCategoryIds(typeof value === 'string' ? value.split(',').map(Number) : value);
                        }
                      }}
                      input={<OutlinedInput label="Subcategory" />}
                      renderValue={(selected) => {
                        if (!selected.length) return <em>Select Subcategories</em>;
                        if (selected.length === masters.subCategories.length && masters.subCategories.length > 0) {
                          return 'All Subcategories Selected';
                        }
                        return masters.subCategories
                          .filter((s) => selected.includes(s.SubCategoryID))
                          .map((s) => s.SubCategoryName)
                          .join(', ');
                      }}
                    >
                      <MenuItem value="all">
                        <Checkbox 
                          checked={masters.subCategories.length > 0 && selectedSubCategoryIds.length === masters.subCategories.length} 
                          indeterminate={selectedSubCategoryIds.length > 0 && selectedSubCategoryIds.length < masters.subCategories.length}
                        />
                        <ListItemText primary="Select All Subcategories" />
                      </MenuItem>
                      {masters.subCategories.map((s) => (
                        <MenuItem key={s.SubCategoryID} value={s.SubCategoryID}>
                          <Checkbox checked={selectedSubCategoryIds.indexOf(s.SubCategoryID) > -1} />
                          <ListItemText primary={s.SubCategoryName} />
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Assigned Role" 
                    value={watch('assignedRoleId') || ''} 
                    {...register('assignedRoleId', {
                      onChange: (e) => {
                        const val = Number(e.target.value);
                        setValue('assignedEmployeeId', '');
                        setValue('escalationEmployeeId', '');
                        setValue('escalationEmployeeId2', '');
                        if (val === 2) {
                          setValue('escalationRoleId', 3);
                          setValue('escalationRoleId2', 5);
                        } else if (val === 3) {
                          setValue('escalationRoleId', 5);
                          setValue('escalationRoleId2', '');
                        } else if (val === 5) {
                          setValue('escalationRoleId', '');
                          setValue('escalationRoleId2', '');
                        }
                      }
                    })}
                  >
                    {visibleRoles.map((r) => <MenuItem key={r.RoleID} value={r.RoleID}>{r.RoleName}</MenuItem>)}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Assigned User" 
                    disabled={Boolean(autoAllocateAll)}
                    value={watch('assignedEmployeeId') || ''} 
                    {...register('assignedEmployeeId')}
                  >
                    {usersForRole(assignedRoleId).map((user) => (
                      <MenuItem key={user.EmployeeID} value={user.EmployeeID}>
                        {user.EmployeeName} ({user.EmployeeID}) - {user.roleName || 'HR'}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Escalation Level 1 Role" 
                    value={watch('escalationRoleId') || ''} 
                    {...register('escalationRoleId', {
                      onChange: () => setValue('escalationEmployeeId', '')
                    })}
                  >
                    {visibleRoles.map((r) => <MenuItem key={r.RoleID} value={r.RoleID}>{r.RoleName}</MenuItem>)}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Escalation Level 1 User" 
                    disabled={Boolean(autoAllocateAll)}
                    value={watch('escalationEmployeeId') || ''} 
                    {...register('escalationEmployeeId')}
                  >
                    {usersForRole(escalationRoleId).map((user) => (
                      <MenuItem key={user.EmployeeID} value={user.EmployeeID}>
                        {user.EmployeeName} ({user.EmployeeID}) - {user.roleName || 'HR'}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Escalation Level 2 Role" 
                    value={watch('escalationRoleId2') || ''} 
                    {...register('escalationRoleId2', {
                      onChange: () => setValue('escalationEmployeeId2', '')
                    })}
                  >
                    <MenuItem value=""><em>None</em></MenuItem>
                    {visibleRoles.map((r) => <MenuItem key={r.RoleID} value={r.RoleID}>{r.RoleName}</MenuItem>)}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <TextField 
                    select 
                    fullWidth 
                    label="Escalation Level 2 User" 
                    disabled={Boolean(autoAllocateAll)}
                    value={watch('escalationEmployeeId2') || ''} 
                    {...register('escalationEmployeeId2')}
                  >
                    {usersForRole(escalationRoleId2).map((user) => (
                      <MenuItem key={user.EmployeeID} value={user.EmployeeID}>
                        {user.EmployeeName} ({user.EmployeeID}) - {user.roleName || 'HR'}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={12}>
                  <Stack direction="row" alignItems="center">
                    <Switch checked={Boolean(watch('isApprovalRequired'))} onChange={(e) => setValue('isApprovalRequired', e.target.checked)} /> 
                    <Typography>Approval required</Typography>
                  </Stack>
                </Grid>

                <Grid size={12}>
                  <Stack direction="row" spacing={1}>
                    <Button type="submit" variant="contained" fullWidth size="large">
                      {editingWorkflow ? 'Update Workflow' : 'Save Workflow'}
                    </Button>
                    {editingWorkflow && (
                      <Button type="button" variant="outlined" size="large" onClick={cancelEdit}>Cancel</Button>
                    )}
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
            <Typography className="section-title" mb={2}>Current Workflows</Typography>
            {workflows.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No workflow assignments configured.</Typography>
            ) : (
              (() => {
                // Group workflows by Category Name
                const grouped = workflows.reduce((acc, w) => {
                  const catName = w.categoryName || 'Uncategorized';
                  if (!acc[catName]) acc[catName] = [];
                  acc[catName].push(w);
                  return acc;
                }, {});

                return Object.entries(grouped).map(([categoryName, items]) => (
                  <Accordion key={categoryName} disableGutters sx={{ mb: 1, border: '1px solid #e2e8f0', borderRadius: '4px', '&:before': { display: 'none' } }}>
                    <AccordionSummary expandIcon={<FiChevronDown />}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography fontWeight={700} color="text.primary">{categoryName}</Typography>
                        <Chip label={`${items.length} subcategories`} size="small" variant="outlined" color="primary" />
                      </Stack>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pt: 0 }}>
                      <Stack spacing={1.5}>
                        {items.map((w) => (
                          <Card key={w.WorkflowID} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                              <Stack spacing={0.5}>
                                <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                                  {w.subCategoryName}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Assigned Role: <strong>{w.assignedRoleName || 'N/A'}</strong> 
                                  {w.assignedEmployeeName ? ` (${w.assignedEmployeeName})` : ' (Auto-allocate)'}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Escalation 1: <strong>{w.escalationRoleName || 'N/A'}</strong> 
                                  {w.escalationEmployeeName ? ` (${w.escalationEmployeeName})` : ' (Auto-allocate)'}
                                </Typography>
                                {w.escalationRoleName2 && (
                                  <Typography variant="body2" color="text.secondary">
                                    Escalation 2: <strong>{w.escalationRoleName2}</strong> 
                                    {w.escalationEmployeeName2 ? ` (${w.escalationEmployeeName2})` : ' (Auto-allocate)'}
                                  </Typography>
                                )}
                                {Boolean(w.IsApprovalRequired) && (
                                  <Chip label="Approval Required" size="small" color="warning" sx={{ width: 'fit-content', mt: 0.5 }} />
                                )}
                              </Stack>
                              <Stack direction="row" spacing={0.5}>
                                <IconButton size="small" color="primary" onClick={() => handleEdit(w)}>
                                  <FiEdit2 />
                                </IconButton>
                                <IconButton size="small" color="error" onClick={() => handleDelete(w.WorkflowID)}>
                                  <FiTrash2 />
                                </IconButton>
                              </Stack>
                            </Stack>
                          </Card>
                        ))}
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                ));
              })()
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}

export default Workflow;
