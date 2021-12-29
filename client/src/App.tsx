import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './App.css';
import PrimaryAppBar from "./components/PrimaryAppBar"
import { setUserSession, isUserLoggedIn, setThemeType } from './helpers/session'

import Login from "./components/views/Login"
import ManageUserView from "./components/views/Users/ManageUserView"
import ManageGateView from "./components/views/Gates/ManageGateView"
import ManageCardView from "./components/views/Cards/ManageCardView"
import ReservationView from "./components/views/Reservations/ReservationsView"
import { IUser } from './data/IUser';
import { createTheme, ThemeProvider, CssBaseline, Button, Container, useScrollTrigger, Toolbar, Box } from '@mui/material';

import { NotifyProvider } from './components/Notify/NotifyProvider'
import { Navigate } from 'react-router-dom';

import { ConfirmProvider } from './components/modals/ConfirmModal';

interface Props {
  /**
   * Injected by the documentation to work in an iframe.
   * You won't need it on your project.
   */
  window?: () => Window;
  children?: React.ReactElement;
}

function ElevationScroll(props: any) {
  // Note that you normally won't need to set the window ref as useScrollTrigger
  // will default to window.
  // This is only being set here because the demo is in an iframe.
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
    target: window ? props.window() : undefined,
  });

  return React.cloneElement(props.children, {
    elevation: trigger ? 4 : 0,
  });
}

const App = (props: Props) => {

  const theme = createTheme({
    palette: {
      mode: 'dark',
      primary: {
        main: '#368bf7',
      },
      secondary: {
        main: '#f19f1c',
      },
      background: {
        default: '#0C0E11',
        paper: '#191b20',
      },
    },
    typography: {
      h1: {
        fontWeight: 600,
        fontSize: 22,
      },
      h2: {
        fontSize: 20,
        fontWeight: 600,
      },
      h4: {
        fontSize: 16,
        fontWeight: 600,
        letterSpacing: '0.05em',
      },
      h3: {
        fontSize: 18,
        fontWeight: 600,
      },
      h5: {
        fontSize: 14,
        letterSpacing: '0.06em',
        fontWeight: 600,
      },
      h6: {
        fontSize: 12,
        fontWeight: 600,
      },
      subtitle1: {
        fontSize: 12,
        fontWeight: 600,
        textDecoration: 'underline',
      },
      subtitle2: {
        fontSize: 10,
        fontWeight: 600,
        textDecoration: 'underline',
      },
      body1: {
        fontSize: 12,
      },
      body2: {
        fontSize: 10,
      },
      button: {
        fontWeight: 500,
        fontSize: 14,
      },
      caption: {
      },
      overline: {
        fontSize: 12,
        fontWeight: 400,
      },
    },
    components: {
      MuiAppBar: {
        styleOverrides: {
          root: {
            color: 'transparent'
          }
        }
      },
      MuiList: {
        styleOverrides: {
          root: {
            dense: true,
          }
        }
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            dense: true,
          }
        }
      },
      MuiTable: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiButtonGroup: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiCheckbox: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiFab: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiFormControl: {
        styleOverrides: {
          root: {
            margin: 'dense',
            size: 'small',
          }
        }
      },
      MuiFormHelperText: {
        styleOverrides: {
          root: {
            margin: 'dense',
          }
        }
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiInputBase: {
        styleOverrides: {
          root: {
            margin: 'dense',
          }
        }
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            margin: 'dense',
          }
        }
      },
      MuiRadio: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiSwitch: {
        styleOverrides: {
          root: {
            size: 'small',
          }
        }
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            margin: 'dense',
            size: 'small',
          }
        }
      },
    },
  });

  //Force render on login/logout
  const [, forceUpdate] = React.useReducer(x => x + 1, 0);

  const onLogin = (user: IUser, token: string, expiresIn: number) => {
    setUserSession(user, token, expiresIn);
    forceUpdate();
  }

  const onLogout = () => {
    localStorage.clear();
    forceUpdate();
  }

  const handleThemeChange = (type: 'dark' | 'light') => {
    setThemeType(type);
    forceUpdate();
  }

  const PrivateRoute = ({ children }: any) => {
    const auth = isUserLoggedIn();
    return auth ? children : <Navigate to="/login" />;
  }

  const HomeRoute = () => {
    const auth = isUserLoggedIn();
    return auth ? <Navigate to="/reservations" /> : <Navigate to="/login" />;
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ConfirmProvider>
        <BrowserRouter >
          <NotifyProvider>
            <PrimaryAppBar onLogout={onLogout} onThemeTypeChange={handleThemeChange} />
            <Toolbar />
            <Box>
              <Routes>
                <Route path="/login" element={<Login onLogin={onLogin} />} />
                <Route path="/users" element={<PrivateRoute><ManageUserView /></PrivateRoute>} />
                <Route path="/cards" element={<PrivateRoute><ManageCardView /></PrivateRoute>} />
                <Route path="/gates" element={<PrivateRoute><ManageGateView /></PrivateRoute>} />
                <Route path="/reservations" element={<PrivateRoute><ReservationView /></PrivateRoute>} />
                <Route path="/" element={<HomeRoute />} />
              </Routes>
            </Box>
          </NotifyProvider>
        </BrowserRouter >
      </ConfirmProvider>
    </ThemeProvider>

  );
}

export default App;
