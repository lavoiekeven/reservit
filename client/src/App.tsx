import React from 'react';
import './App.css';
import { isUserLoggedIn, setThemeType, setUserSession } from './helpers/session';

import { Box, createTheme, CssBaseline, ThemeProvider, useScrollTrigger } from '@mui/material';
import { User } from './types/User';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NotifyProvider } from './components/Notify/NotifyProvider';
import { ConfirmProvider } from './components/modals/ConfirmModal';
import Login from './components/views/Admin/Login';

import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import Navigator from './components/Navigator';
import ManageCardView from './components/views/Admin/Cards/ManageCardView';
import ManageGateView from './components/views/Admin/Gates/ManageGateView';
import ManagePricingModelView from "./components/views/Admin/PricingModel/ManagePricingModelView";
import ReservationView from './components/views/Admin/Reservations/ReservationsView';
import ManageResourceTypeView from './components/views/Admin/ResourceTypes/ManageResourceTypeView';
import ManageResourceView from './components/views/Admin/Resources/ManageResourceView';
import ManageUserView from './components/views/Admin/Users/ManageUserView';
import CampFieldReservationCompleted from './components/views/Public/CampFieldReservationCompletedView';
import PublicReservation from './components/views/Public/CampFieldReservationView';
import PoliciesView from './components/views/Admin/Policies/PoliciesView';

let theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#21A651',
    },

    /*secondary: {
      main: '#0679FF',
    },
    /*background: {
      default: '#263340',
      paper: '#1D2833'
    }

  },
  typography: {
    button: {
      fontWeight: 500,
      fontSize: 14,
    },
    h5: {
      fontWeight: 500,
      fontSize: 26,
      letterSpacing: 0.5,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiTab: {
      defaultProps: {
        disableRipple: true,
      },
    },
  },
  mixins: {
    toolbar: {
      minHeight: 48,
    },*/
  },
  components: {
    // Name of the component
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          backgroundColor: "#263340", // Custom background color
          color: "#fff", // Text color
          p: 0,
          m: 0,
          lineHeight: 1,
          fontSize: "1,2rem"
        },
      },
    },
  },
});

/*theme = {
  ...theme,
  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#2F3D4C',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          size: 'small',
          textTransform: 'none',
        },
        contained: {
          boxShadow: 'none',
          '&:active': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          marginLeft: theme.spacing(1),
        },
        indicator: {
          height: 3,
          borderTopLeftRadius: 3,
          borderTopRightRadius: 3,
          backgroundColor: theme.palette.common.white,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          margin: '0 16px',
          minWidth: 0,
          padding: 0,
          [theme.breakpoints.up('md')]: {
            padding: 0,
            minWidth: 0,
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          padding: theme.spacing(1),
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 4,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgb(255,255,255,0.15)',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          '&.Mui-selected': {
            color: '#21A651',
          },
        },
      },
    },
    MuiListItemText: {
      styleOverrides: {
        primary: {
          fontSize: 14,
          fontWeight: theme.typography.fontWeightMedium,
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: {
          color: 'inherit',
          minWidth: 'auto',
          marginRight: theme.spacing(2),
          '& svg': {
            fontSize: 20,
          },
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          width: 32,
          height: 32,
        },
      },
    },
  },
};*/

const App = () => {

  const drawerWidth = 256;

  //Force render on login/logout
  const [, forceUpdate] = React.useReducer(x => x + 1, 0);

  const onLogin = (user: User, token: string, expiresIn: number) => {
    setUserSession(user, token, expiresIn);
    forceUpdate();
  }

  const onLogout = () => {
    localStorage.clear();
    forceUpdate();
  }

  const PrivateRoute = ({ children }: any) => {
    const auth = isUserLoggedIn();
    return auth ? children : <Navigate to="/admin/login" />;
  }

  const HomeRoute = () => {
    const auth = isUserLoggedIn();
    return auth ? <Navigate to="/admin/reservations" /> : <Navigate to="/admin/login" />;
  }

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterMoment}>
          <ConfirmProvider>
            <BrowserRouter >
              <NotifyProvider>
                {(isUserLoggedIn() && window.location.pathname.startsWith("/admin")) ?
                  <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
                    <Navigator onLogout={onLogout} PaperProps={{ style: { width: drawerWidth } }}
                      sx={{ display: { sm: 'block', xs: 'none' } }} />
                  </Box>
                  : null
                }
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', width: { sm: `calc(100% - ${drawerWidth}px)` } }}>
                  <Box component="main" sx={{ flex: 1 }}>
                    <Routes>
                      <Route path="/admin" element={<HomeRoute />} />
                      <Route path="/admin/login" element={<Login onLogin={onLogin} />} />
                      <Route path="/admin/users" element={<PrivateRoute><ManageUserView /></PrivateRoute>} />
                      <Route path="/admin/cards" element={<PrivateRoute><ManageCardView /></PrivateRoute>} />
                      <Route path="/admin/gates" element={<PrivateRoute><ManageGateView /></PrivateRoute>} />
                      <Route path="/admin/resources" element={<PrivateRoute><ManageResourceView /></PrivateRoute>} />
                      <Route path="/admin/reservations" element={<PrivateRoute><ReservationView /></PrivateRoute>} />
                      <Route path="/admin/pricingmodels" element={<PrivateRoute><ManagePricingModelView /></PrivateRoute>} />
                      <Route path="/admin/resourcetypes" element={<PrivateRoute><ManageResourceTypeView /></PrivateRoute>} />
                      <Route path="/admin/policies" element={<PrivateRoute><PoliciesView /></PrivateRoute>} />
                      <Route path="/completed" element={<CampFieldReservationCompleted />} />
                      <Route path="*" element={<PublicReservation />} />
                    </Routes>
                  </Box>
                </Box>

              </NotifyProvider>
            </BrowserRouter >
          </ConfirmProvider>
        </LocalizationProvider>
      </Box>
    </ThemeProvider >

  );
}

export default App;
