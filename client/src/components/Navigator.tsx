import CalendarViewMonthIcon from '@mui/icons-material/CalendarViewMonth';
import CategoryIcon from '@mui/icons-material/Category';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import HomeIcon from '@mui/icons-material/Home';
import InfoIcon from '@mui/icons-material/Info';
import LogoutIcon from '@mui/icons-material/Logout';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import SellingModelOnIcon from '@mui/icons-material/MonetizationOn';
import PeopleIcon from '@mui/icons-material/People';
import SensorDoorIcon from '@mui/icons-material/SensorDoor';
import SettingsIcon from '@mui/icons-material/Settings';
import TerrainIcon from '@mui/icons-material/Terrain';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer, { DrawerProps } from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import PolicyIcon from '@mui/icons-material/Policy';

import i18next from 'i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import Logo from '../images/logo-only1.png';
import React from 'react';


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
    onLogout: () => void
}

export default function Navigator(props: Props) {
    const { ...other } = props;
    const navigate = useNavigate();
    const location = useLocation();

    const categories = [
        {
            id: 'reservations',
            label: i18next.t("Navigator.reservations"),
            children: [
                { id: 'calendar', label: i18next.t("Navigator.calendar"), icon: <CalendarViewMonthIcon />, path: '/admin/reservations', },
                { id: 'resources', label: i18next.t("Navigator.resources"), icon: <TerrainIcon />, path: '/admin/resources' },
                { id: 'SellingModel', label: i18next.t("Navigator.SellingModel"), icon: <SellingModelOnIcon />, path: '/admin/pricingmodels' },
                { id: 'Policies', label: i18next.t("Navigator.Policies"), icon: <PolicyIcon />, path: '/admin/policies' },
                { id: 'resourcetypes', label: i18next.t("Navigator.resourcetypes"), icon: <CategoryIcon />, path: '/admin/resourcetypes' },
            ],
        },
        {
            id: 'access',
            label: i18next.t("Navigator.access"),
            children: [
                { id: 'cards', label: i18next.t("Navigator.cards"), icon: <CreditCardIcon />, path: '/admin/cards' },
                { id: 'users', label: i18next.t("Navigator.users"), icon: <PeopleIcon />, path: '/admin/users' },
                { id: 'Portes et barrières', label: i18next.t("Navigator.gate"), icon: <SensorDoorIcon />, path: '/admin/gates' },
            ],
        },
        {
            id: 'admin',
            label: i18next.t("Navigator.admin"),
            children: [
                { id: 'Configurations', label: i18next.t("Navigator.configurations"), icon: <SettingsIcon />, path: '/admin/configurations' },
                { id: 'Historique', label: i18next.t("Navigator.history"), icon: <ManageSearchIcon />, path: '/admin/history' },
            ],
        },
        {
            id: 'help',
            label: i18next.t("Navigator.help"),
            children: [
                { id: 'À propos', label: i18next.t("Navigator.about"), icon: <InfoIcon />, path: '/admin/about' },
            ],
        },
        {
            id: 'myaccount',
            label: i18next.t("Navigator.myaccount"),
            children: [
                { id: 'Profile', label: i18next.t("Navigator.profile"), icon: <ManageAccountsIcon />, path: '/admin/profile' },
                { id: 'Se déconnecter', label: i18next.t("Navigator.disconnect"), icon: <LogoutIcon />, onClick: props.onLogout },
            ],
        },
    ];

    return (
        <Drawer variant="permanent" {...other}>
            <List disablePadding>
                <ListItem sx={{ ...item, ...itemCategory, fontSize: 22, color: '#fff' }}>
                    <img style={{ height: 80, color: 'white' }} src={Logo} alt="this is car image" />
                </ListItem>
                <ListItem sx={{ ...item, ...itemCategory }}>
                    <ListItemIcon>
                        <HomeIcon />
                    </ListItemIcon>
                    <ListItemText>{i18next.t("Navigator.mysite")}</ListItemText>
                </ListItem>
                {categories.map(({ id, label, children }) => (
                    <Box key={id} sx={{ bgcolor: '#1D2833' }}>
                        <ListItem sx={{ py: 2, px: 3 }}>
                            <ListItemText sx={{ color: '#fff' }}>{label}</ListItemText>
                        </ListItem>
                        {children.map(({ id: childId, label: childLabel, icon, path, onClick }) => (
                            <ListItem disablePadding key={childId}>
                                <ListItemButton selected={location.pathname.includes(path ? path : '')} sx={item} onClick={onClick ? onClick : () => { if (path) navigate(path); }}>
                                    <ListItemIcon>{icon}</ListItemIcon>
                                    <ListItemText>{childLabel}</ListItemText>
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