import CalendarViewMonthIcon from '@mui/icons-material/CalendarViewMonth';
import CategoryIcon from '@mui/icons-material/Category';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LogoutIcon from '@mui/icons-material/Logout';
import SellingModelOnIcon from '@mui/icons-material/MonetizationOn';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PeopleIcon from '@mui/icons-material/People';
import PolicyIcon from '@mui/icons-material/Policy';
import Receipt from '@mui/icons-material/Receipt';
import SettingsIcon from '@mui/icons-material/Settings';
import TerrainIcon from '@mui/icons-material/Terrain';
import { IconButton, Stack } from '@mui/material';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer, { DrawerProps } from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import i18next from 'i18next';
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Info } from '../types/Info';
import useAppSettings from './hooks/AppSettingsProvider';

const item = {
    py: '2px',
    px: 3,
    color: 'rgba(255, 255, 255, 0.7)',
    '&:hover, &:focus': {
        bgcolor: 'rgba(255, 255, 255, 0.08)',
    },
};

const itemCategory = {
    boxShadow: '0 -1px 0 rgb(255,255,255,0.1) inset',
    py: 1.5,
    px: 3,
};

interface Props extends DrawerProps {
    onLogout: () => void,
    info?: Info | null
}

export default function Navigator(props: Props) {

    const { appSettings } = useAppSettings();

    const [open, setOpen] = React.useState(true);
    const navigate = useNavigate();
    const location = useLocation();
    /*{
                id: 'access',
                label: i18next.t("Navigator.access"),
                children: [
                    /*{ id: 'cards', label: i18next.t("Navigator.cards"), icon: <CreditCardIcon />, path: '/admin/cards' },
    
                    /*{ id: 'Portes et barrières', label: i18next.t("Navigator.gate"), icon: <SensorDoorIcon />, path: '/admin/gates' },
                ],
            },*/
    const categories = [
        {
            id: 'reservations',
            label: i18next.t("Navigator.reservations"),
            children: [
                { id: 'calendar', label: i18next.t("Navigator.calendar"), icon: <CalendarViewMonthIcon color='info' />, path: '/admin/reservations', },
            ],
        },
        {
            id: 'admin',
            label: i18next.t("Navigator.admin"),
            children: [
                { id: 'invoices', label: i18next.t("Navigator.invoices"), icon: <Receipt color='info' />, path: '/admin/invoices' },
                { id: 'resources', label: i18next.t("Navigator.resources"), icon: <TerrainIcon color='info' />, path: '/admin/resources' },
                { id: 'SellingModel', label: i18next.t("Navigator.SellingModel"), icon: <SellingModelOnIcon color='info' />, path: '/admin/pricingmodels' },
                { id: 'Policies', label: i18next.t("Navigator.Policies"), icon: <PolicyIcon color='info' />, path: '/admin/policies' },
            ],
        },
        {
            id: 'settings',
            label: i18next.t("Navigator.settings"),
            children: [
                { id: 'resourcetypes', label: i18next.t("Navigator.resourcetypes"), icon: <CategoryIcon color='info' />, path: '/admin/resourcetypes' },
                { id: 'Notifications', label: i18next.t("Navigator.notifications"), icon: <NotificationsIcon color='info' />, path: '/admin/notifications' },
                { id: 'Configurations', label: i18next.t("Navigator.configurations"), icon: <SettingsIcon color='info' />, path: '/admin/configurations' },
                { id: 'users', label: i18next.t("Navigator.users"), icon: <PeopleIcon color='info' />, path: '/admin/users' }
            ],
        },
        {
            id: 'myaccount',
            label: i18next.t("Navigator.myaccount"),
            children: [
                /*{ id: 'Profile', label: i18next.t("Navigator.profile"), icon: <ManageAccountsIcon />, path: '/admin/profile' },*/
                { id: 'Se déconnecter', label: i18next.t("Navigator.disconnect"), icon: <LogoutIcon color='info' />, onClick: props.onLogout }
            ],
        },
    ];

    return (
        <Drawer variant="permanent" open={true} sx={{
            width: open ? 200 : 80,
            flexShrink: 0,
            whiteSpace: 'nowrap',
            boxSizing: 'border-box',
            p: 0
        }}>
            <List disablePadding sx={{ p: 0 }} dense={true}>
                <ListItem sx={{ ...item, ...itemCategory, fontSize: 22, color: '#fff', p: 1 }}>
                    <Box display="flex" justifyContent="center" alignItems="center" width="100%">
                        <img style={{ maxHeight: 60, maxWidth: open ? 150 : 35, color: 'white' }} src={'/api/images/' + appSettings.companyLogoImageUid} />
                    </Box>
                </ListItem>
                <ListItem sx={{ p: 0, m: 0, ...item, ...itemCategory, px: 1, width: open ? 200 : 80, backgroundColor: '#2c3d4eff', justifyContent: open ? 'space-between' : 'center' }}
                    onClick={() => setOpen(!open)}>
                    <IconButton size='small' sx={{ p: 0, m: 0 }} onClick={() => setOpen(!open)}>
                        {open ? (
                            <ChevronLeftIcon />
                        ) : (
                            <ChevronRightIcon />
                        )}
                    </IconButton>
                </ListItem>
                {categories.map(({ id, label, children }) => (
                    <Box key={id} sx={{ bgcolor: '#1D2833', p: 0 }}>
                        {open && <ListItem sx={{ py: 2, px: 1 }}>
                            <ListItemText sx={{ color: '#fff' }}>{label}</ListItemText>
                        </ListItem>}
                        {children.map(({ id: childId, label: childLabel, icon, path, onClick }: any) => (
                            <ListItem disablePadding key={childId} sx={{ m: 0, p: 0 }} onClick={onClick ? onClick : () => { if (path) navigate(path); }}>

                                <ListItemButton sx={{ m: 0, px: 0 }} selected={path ? location.pathname.includes(path ? path : '') : false} onClick={onClick ? onClick : () => { if (path) navigate(path); }}>
                                    {<ListItemIcon sx={{ m: 0, px: '12px' }}>{icon}</ListItemIcon>}
                                    {open && <ListItemText sx={{ color: '#fff' }}>{childLabel}</ListItemText>}
                                </ListItemButton>
                            </ListItem>
                        ))}
                        <Divider sx={{ mt: 2 }} />
                    </Box>
                ))}
            </List>
        </Drawer >
    );
}
