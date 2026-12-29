import { Avatar, Box, Button, Chip, Stack, IconButton } from '@mui/material';
import { FiLogOut, FiMenu } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../NotificationBell/NotificationBell';
import { useAuth } from '../../context/AuthContext';
import styles from './Header.module.css';

function Header({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const isEmployeeLogin = (user?.roleName || 'Employee') === 'Employee';
    await logout();

    if (isEmployeeLogin) {
      window.close();

      // Browsers only allow scripts to close tabs that were opened by script.
      // Keep manually opened tabs in a safe, logged-out state as a fallback.
      window.setTimeout(() => {
        if (!window.closed) navigate('/login', { replace: true });
      }, 100);
      return;
    }

    navigate('/login', { replace: true });
  };

  return (
    <header className={styles.header}>
      <IconButton 
        color="inherit" 
        aria-label="open drawer" 
        edge="start" 
        onClick={onToggleSidebar}
        className={styles.menuButton}
      >
        <FiMenu />
      </IconButton>
      <Box className={styles.spacer} />
      <Stack direction="row" alignItems="center" spacing={1.2} className={styles.headerRight}>
        <NotificationBell />
        <Chip size="small" label={user?.roleName || 'Employee'} color="primary" variant="outlined" className={styles.roleChip} />
        <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14 }}>
          {(user?.EmployeeName || user?.Email || 'U').slice(0, 1)}
        </Avatar>
        <Box className={styles.userText}>
          <strong>{user?.EmployeeName || 'User'}</strong>
          <span>{user?.DepartmentName || user?.Email || 'HR Portal'}</span>
        </Box>
        <Button variant="outlined" size="small" startIcon={<FiLogOut />} onClick={handleLogout} className={styles.logoutBtn}>Logout</Button>
      </Stack>
    </header>
  );
}

export default Header;
