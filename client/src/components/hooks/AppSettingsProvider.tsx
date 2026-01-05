import React, { useContext, useEffect } from "react";
import { Info } from "../../types/Info";

type AppInfoContextType = {
  appSettings: Info;
  setAppSettings: React.Dispatch<React.SetStateAction<Info>>;
};
const AppSettingsContext = React.createContext<AppInfoContextType | undefined>(undefined);

export const AppSettingsProvider = (props: { children: React.ReactNode, appSettings: Info | null }) => {
  const [appSettings, setAppSettings] = React.useState<Info>(props.appSettings ?? {
    reservationType: '',
    reservationInfoMessage: '',
    reservationBackgroundImageUid: '',
    campsiteMapImageUid: '',
    campsiteLicenceNumber: '',
    availableResourceTypes: [],
    companyName: '',
    companyEmail: '',
    companyWebsite: '',
    companyPhone: '',
    companyLogoImageUid: '',
    paymentPlatform: 'square',
    taxes: [],
    currency: 'CAD',
  });

  useEffect(() => {
    if (props.appSettings)
      setAppSettings(props.appSettings);
  }, [props.appSettings]);

  return (<AppSettingsContext.Provider value={{ appSettings, setAppSettings }}>
    {props.children}
  </AppSettingsContext.Provider>)
}

// eslint-disable-next-line react-refresh/only-export-components
export default () => {
  const context = useContext(AppSettingsContext);
  if (!context) throw new Error("useAppSettings must be used within AppSettingsProvider");
  return context;
}
