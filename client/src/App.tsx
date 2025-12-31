import React, { useEffect } from 'react';
import './App.css';
import { isUserLoggedIn, setUserSession } from './helpers/session';

import { Box, CircularProgress, createTheme, CssBaseline, ThemeProvider } from '@mui/material';
import { User } from './types/User';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NotifyProvider } from './components/hooks/NotifyProvider';
import { ConfirmProvider } from './components/modals/ConfirmModal';
import Login from './components/views/Admin/Login';

import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import Navigator from './components/Navigator';
import ManageCardView from './components/views/Admin/Cards/ManageCardView';
import ManageGateView from './components/views/Admin/Gates/ManageGateView';
import PoliciesView from './components/views/Admin/Policies/PoliciesView';
import ManagePricingModelView from "./components/views/Admin/PricingModel/ManagePricingModelView";
import ReservationView from './components/views/Admin/Reservations/ReservationsView';
import ManageResourceTypeView from './components/views/Admin/ResourceTypes/ManageResourceTypeView';
import ManageResourceView from './components/views/Admin/Resources/ManageResourceView';
import ManageUserView from './components/views/Admin/Users/ManageUserView';
import BaseReservationView from './components/views/Public/Base/BaseReservationView';
import CampFieldReservationView from './components/views/Public/CampField/CampFieldReservationView';
import PublicReservationCompletedView from './components/views/Public/PublicReservationCompletedView';

import { LoadingProvider } from './components/hooks/LoadingProvider';
import ConfigurationView from './components/views/Admin/ConfigurationView';
import NotificationSettings from './components/views/Admin/Notifications/NotificationSettings';
import request from './helpers/myAxios';
import { Info } from './types/Info';
import useAppSettings, { AppSettingsProvider } from './components/hooks/AppSettingsProvider';
import { InvoicePrintable } from './components/views/Public/Invoice/PublicInvoiceView';
import InvoiceView from './components/views/Admin/Invoice/InvoiceView';

const theme = createTheme({
  palette: {
    mode: 'light',
    /*primary: {
      main: '#21A651',
    },*/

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
          //backgroundColor: "#263340", // Custom background color
          //color: "#fff", // Text color
          p: 0,
          m: 0,
          lineHeight: 1,
          fontSize: "1,3rem"
        },
      },
    },
  },
});

const PublicReservation = () => {
  const { appSettings } = useAppSettings();

  if (appSettings.reservationType === 'campingField')
    return <CampFieldReservationView />;
  return <BaseReservationView />;

}

const App = () => {

  const [appSettings, setAppSettings] = React.useState<Info | null>(null);


  useEffect(() => {
    request().get('/api/public/info').then((res) => {
      setAppSettings(res.data);
    }).catch((err) => {
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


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

  if (!appSettings || appSettings.reservationType === '')
    return <Box
      sx={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.6)', // optional overlay
        zIndex: (theme) => theme.zIndex.modal + 1
      }}
    >
      <CircularProgress size={200} />
    </Box>

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <CssBaseline />
        <LocalizationProvider dateAdapter={AdapterMoment}>
          <AppSettingsProvider appSettings={appSettings}>
            <ConfirmProvider>
              <BrowserRouter >
                <NotifyProvider>
                  <LoadingProvider>
                    {(isUserLoggedIn() && window.location.pathname.startsWith("/admin")) ?
                      <Navigator onLogout={onLogout}
                      />
                      : null
                    }
                    <Box component="main" sx={{ flexGrow: 1 }}>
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
                        <Route path="/admin/configurations" element={<PrivateRoute><ConfigurationView /></PrivateRoute>} />
                        <Route path="/admin/notifications" element={<PrivateRoute><NotificationSettings /></PrivateRoute>} />
                        <Route path="/admin/invoices" element={<PrivateRoute><InvoiceView /></PrivateRoute>} />
                        <Route path="/completed" element={<PublicReservationCompletedView />} />
                        <Route path="/invoice" element={<InvoicePrintable />} />
                        <Route path="*" element={<PublicReservation />} />
                      </Routes>
                    </Box>
                  </LoadingProvider>
                </NotifyProvider>
              </BrowserRouter >
            </ConfirmProvider>
          </AppSettingsProvider>
        </LocalizationProvider>
      </Box >
    </ThemeProvider >

  );
}

export default App;
