import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { makeStyles } from "./hooks/makeStyles";
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import MenuItem from '@mui/material/MenuItem';
import Menu from '@mui/material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import SettingsIcon from '@mui/icons-material/Settings';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import KeyIcon from '@mui/icons-material/VpnKey';

import { Trans } from 'react-i18next';

import { isUserLoggedIn, getLoggedUser } from '../helpers/session';
import { Box, Button } from '@mui/material';
import ChangePasswordModal from './ChangePasswordModal';

import Logo from '../images/logo-only.png';

const useStyles = makeStyles()(theme => ({
    bar: {
        zIndex: theme.zIndex.drawer + 1,
        color: 'whitesmoke'
    },
    grow: {
        flexGrow: 1
    },
    menuButton: {
        marginRight: theme.spacing(2),
    },
    title: {
        display: 'none',
        [theme.breakpoints.up('sm')]: {
            display: 'block',
        },
        paddingRight: '20px'
    },
    sectionDesktop: {
        display: 'none',
        [theme.breakpoints.up('md')]: {
            display: 'flex',
        },
    },
    createButton: {
        marginLeft: '10px'
    },
    link: {
        color: theme.palette.primary.main,
        textDecoration: "inherit",
        /*...theme.typography.caption,*/
        fontSize: 16,
        fontWeight: "bold",
        paddingLeft: 10,
        paddingRight: 10
    },
    currentLocation: {
        fontWeight: "bold",
        textDecoration: 'underline'
    }
}));

interface PrimaryAppBarProps {
    onLogout: Function,
    onThemeTypeChange: (type: 'light' | 'dark') => void
}

const PrimaryAppBar = (props: PrimaryAppBarProps) => {
    const { classes } = useStyles();
    const [openChangePassword, setOpenChangePassword] = React.useState(false);
    const [settingsAnchorEl, setSettingsAnchorEl] = React.useState(null);
    const [profileAnchorEl, setProfileAnchorEl] = React.useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    const isSettingsMenuOpen = Boolean(settingsAnchorEl);
    const isProfileMenuOpen = Boolean(profileAnchorEl);

    const handleSettingsMenuOpen = (event: React.BaseSyntheticEvent) => {
        setSettingsAnchorEl(event.currentTarget);
    };

    const handleSettingsMenuClose = () => {
        setSettingsAnchorEl(null);
    };

    const handleLogout = () => {
        props.onLogout();
        handleSettingsMenuClose();
        handleProfileMenuClose();
        navigate("/login");
    };

    const handleProfileMenuOpen = (event: React.BaseSyntheticEvent) => {
        setProfileAnchorEl(event.currentTarget);
    };
    const handleProfileMenuClose = () => {
        setProfileAnchorEl(null);
    };

    const handleChangePassword = () => {
        handleProfileMenuClose();
        setOpenChangePassword(true);
    }

    const loggedUser = getLoggedUser();
    const loggerName = loggedUser ? (loggedUser.first_name + ' ' + loggedUser.last_name) : '';

    const menuId = 'primary-search-account-menu';
    const renderMenu = (
        <Menu anchorEl={profileAnchorEl} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} id={menuId} keepMounted transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            open={isProfileMenuOpen} onClose={handleProfileMenuClose}>
            <MenuItem onClick={handleChangePassword}> <KeyIcon /><Trans i18nKey='PrimaryAppBar.changePassword' /> </MenuItem>
            <MenuItem onClick={handleLogout}> <ExitToAppIcon /><Trans i18nKey='PrimaryAppBar.logout' /> </MenuItem>
        </Menu>
    );

    let menu = [];
    if (isUserLoggedIn()) {
        menu.push(<Button color="inherit" key='manageAccess'><Link to="/cards" className={classes.link}><Trans i18nKey='PrimaryAppBar.manageAccess' /></Link></Button>);
        menu.push(<Button color="inherit" key='manageGate'><Link to="/gates" className={classes.link}><Trans i18nKey='PrimaryAppBar.manageGate' /></Link></Button>);
        menu.push(<Button color="inherit" key='manageUsers'><Link to="/users" className={classes.link}><Trans i18nKey='PrimaryAppBar.manageUser' /></Link></Button>);
        menu.push(<Button color="inherit" key='reservations'><Link to="/reservations" className={classes.link}><Trans i18nKey='PrimaryAppBar.reservations' /></Link></Button>);
    }

    return (
        <AppBar className={classes.bar} color='inherit'>
            <Toolbar>
                <div style={{ paddingRight: 10 }}>
                    <img style={{ height: 50, color: 'white' }} src={Logo} alt="this is car image" />
                </div>
                {menu}
                <div className={classes.grow} />
                <div className={classes.sectionDesktop}>
                    <IconButton onClick={handleSettingsMenuOpen} color="inherit">
                        <SettingsIcon color="secondary" />
                    </IconButton>
                </div>

                {isUserLoggedIn() ?
                    <div className={classes.sectionDesktop}>
                        <Button onClick={handleProfileMenuOpen} color="inherit">
                            <AccountCircleIcon /><Typography variant='button'> {loggerName}</Typography>
                        </Button>
                    </div>
                    : <div />
                }
                {renderMenu}
            </Toolbar>
            <ChangePasswordModal open={openChangePassword} userId={getLoggedUser()?.id} onClose={() => { setOpenChangePassword(false); }} />
        </AppBar>
    );
}

export default PrimaryAppBar;