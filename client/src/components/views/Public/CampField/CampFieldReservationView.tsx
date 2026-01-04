import InfoIcon from '@mui/icons-material/Info';
import MapIcon from '@mui/icons-material/Map';
import SearchIcon from '@mui/icons-material/Search';
import WarningIcon from '@mui/icons-material/Warning';
import { Box, Button, Fab, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker } from '@mui/x-date-pickers';
import i18next from 'i18next';
import moment from 'moment';
import React, { FocusEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import request from '../../../../helpers/myAxios';
import { formatPrice } from '../../../../helpers/Tools';
import { CampField } from '../../../../types/CampField';
import { ReservationSession } from '../../../../types/Reservation';
import useAppSettings from '../../../hooks/AppSettingsProvider';
import { useNotify } from '../../../hooks/NotifyProvider';
import PublicReservationModal from '../PublicReservationModal';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from './CampFieldServiceIcon';
import CampSiteMapModal from './CampSiteMapModal';


const rvSizes = [{ value: 8, label: "8 pi. (2,4 m)" },
{ value: 9, label: "9 pi. (2,7 m)" },
{ value: 10, label: "10 pi. (3,0 m)" },
{ value: 11, label: "11 pi. (3,3 m)" },
{ value: 12, label: "12 pi. (3,6 m)" },
{ value: 13, label: "13 pi. (3,9 m)" },
{ value: 14, label: "14 pi. (4,2 m)" },
{ value: 15, label: "15 pi. (4,5 m)" },
{ value: 16, label: "16 pi. (4,8 m)" },
{ value: 17, label: "17 pi. (5,1 m)" },
{ value: 18, label: "18 pi. (5,4 m)" },
{ value: 19, label: "19 pi. (5,7 m)" },
{ value: 20, label: "20 pi. (6,0 m)" },
{ value: 21, label: "21 pi. (6,4 m)" },
{ value: 22, label: "22 pi. (6,7 m)" },
{ value: 23, label: "23 pi. (7,0 m)" },
{ value: 24, label: "24 pi. (7,3 m)" },
{ value: 25, label: "25 pi. (7,6 m)" },
{ value: 26, label: "26 pi. (7,9 m)" },
{ value: 27, label: "27 pi. (8,2 m)" },
{ value: 28, label: "28 pi. (8,5 m)" },
{ value: 29, label: "29 pi. (8,8 m)" },
{ value: 30, label: "30 pi. (9,1 m)" },
{ value: 31, label: "31 pi. (9,4 m)" },
{ value: 32, label: "32 pi. (9,7 m)" },
{ value: 33, label: "33 pi. (10,0 m)" },
{ value: 34, label: "34 pi. (10,3 m)" },
{ value: 35, label: "35 pi. (10,6 m)" },
{ value: 36, label: "36 pi. (10,9 m)" },
{ value: 37, label: "37 pi. (11,2 m)" },
{ value: 38, label: "38 pi. (11,5 m)" },
{ value: 39, label: "39 pi. (11,8 m)" },
{ value: 40, label: "40 pi. (12,1 m)" },
{ value: 41, label: "41 pi. (12,4 m)" },
{ value: 42, label: "42 pi. (12,8 m)" },
{ value: 43, label: "43 pi. (13,1 m)" },
{ value: 44, label: "44 pi. (13,4 m)" },
{ value: 45, label: "45 pi. (13,7 m)" },
{ value: 46, label: "46 pi. (14,0 m)" },
{ value: 47, label: "47 pi. (14,3 m)" },
{ value: 48, label: "48 pi. (14,6 m)" },
{ value: 49, label: "49 pi. (14,9 m)" },
{ value: 50, label: "50pi. (15,2 m)" }];

export default function PublicReservation() {

    const { appSettings } = useAppSettings();
    /*const screenSize = useScreenSize();
    const confirm = useConfirm();*/
    const notify = useNotify();

    const [showMap, setShowMap] = React.useState<boolean>(false);
    const [arrivalDate, setArrivalDate] = React.useState<Date>(new Date());
    const [serviceType, setServiceType] = React.useState<'service2' | 'service3'>('service3');
    const [adultCount, setAdultCount] = React.useState<number>(2);
    const [childCount, setChildCount] = React.useState<number>(2);

    const [rvType, setRvType] = React.useState<'rvTypeTent' | 'rvTypeTentTrailer' | 'rvTypeTrailer' | 'rvTypeCampingCar' | 'rvTypeFifthwheel'>('rvTypeTrailer');
    const [rvLength, setRvLength] = React.useState(8);

    const [reservationSession, setReservationSession] = React.useState<ReservationSession | null>(null);

    const [results, setResults] = React.useState<CampField[]>([]);

    const { i18n } = useTranslation();
    const [, setCurrentLanguage] = useState(i18n.language);

    // Listen for language changes
    useEffect(() => {
        const handleLanguageChange = (lng: string) => {
            setCurrentLanguage(lng); // Update state to trigger re-render
        };

        i18n.on('languageChanged', handleLanguageChange);

        // Cleanup the event listener on unmount
        return () => {
            i18n.off('languageChanged', handleLanguageChange);
        };
    }, [i18n]);

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
    };


    const getMinimumSleepCount = (date: Date) => {

        /*if (moment(date).day() === 5 || moment(date).day() === 6)
            return 2;*/
        return 1;
    };

    const [sleepCount, setSleepCount] = React.useState<number>(getMinimumSleepCount(new Date()));

    /*useEffect(() => {
        if ((sleepCount as any) !== '') {
            if (sleepCount < getMinimumSleepCount(arrivalDate)) {
                setSleepCount(getMinimumSleepCount(arrivalDate));
            }
        }

        setResults([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arrivalDate, sleepCount])*/

    useEffect(() => {
        setResults([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceType, rvType, rvLength])

    const handleSearch = () => {

        if (!arrivalDate) {
            notify.error(i18next.t('PublicReservation.msgMustSelectArrivalDate'));
        }
        else if (!sleepCount || sleepCount < 0) {
            notify.error(i18next.t('PublicReservation.msgMustSelectSleepCount'));
        }
        else {
            const params = { type: 'campingField', arrivalDate, serviceType, sleepCount, rvType, rvLength, adultCount, childCount, language: i18next.language };

            request().get('/api/public', { params }).then((res) => {
                if (res.data.length === 0)
                    notify.info(i18next.t('PublicReservation.msgNoCampingFieldFound'));

                setResults(res.data);

            }).catch((err) => {
                if (err.response && err.response.status === 404)
                    setResults([]);
                else
                    notify.info(i18next.t('PublicReservation.msgNoCampingFieldFound'));
            });
        }
    }
    const handleLock = (campField: CampField) => {

        const body = {
            startDate: arrivalDate,
            dayCount: sleepCount,
            serviceType,
            rvType,
            rvLength,
            resourceId: campField.id,
            pricingModelId: campField.schedule_pricing_model_id,
            adultCount,
            childCount,
            language: i18next.language
        };

        request().post('/api/public/lock/' + campField.id, body).then((res) => {
            setReservationSession({ ...res.data, resource: campField });
        }).catch((err) => {
            notify.error(i18next.t('PublicReservation.msgLockFailed'));
        });
    }

    const availableCampFields = results.map(item =>
        <Box key={item.id} sx={{ width: "100%", border: 1, p: 1, borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#FFFFFFDD', borderColor: '#CCCCCC' }}>
            <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: { md: "200px" } }}>{item.name}</Typography>
            {getElectricityIcon(item)}
            {getWaterIcon(item)}
            {getSewersIcon(item)}

            <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{item.description}</Typography>
            <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', pr: 1 }}>{formatPrice(item.unitPrice) + i18next.t('PublicReservation.pricePerDay')}</Typography>
                <Button variant="contained" size='small' color='info' onClick={e => handleLock(item)}>{i18next.t('PublicReservation.reserve')}</Button>
            </Box>
        </Box>
    );

    const handleSleepCountBlur = (e: FocusEvent<HTMLInputElement>) => {
        if (sleepCount < getMinimumSleepCount(arrivalDate))
            setSleepCount(getMinimumSleepCount(arrivalDate));
    };

    console.log(i18next.language);

    return (
        <Box sx={{
            /*position: 'absolute',*/
            width: '100%',
            height: '100%',
            backgroundImage: `url('/api/images/${appSettings.reservationBackgroundImageUid}')`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundAttachment: "fixed"
        }}>
            <Grid container>
                <Grid size={{ xs: 2, lg: 2 }} sx={{ maxWidth: { xs: 150, md: 300 } }} justifyContent="center" alignItems="center">
                    <Link to={appSettings.companyWebsite || '#'}>
                        <img style={{ marginTop: '20px', marginLeft: '20px', height: '100px' }} src={'/api/images/' + appSettings.companyLogoImageUid} alt="CampingDomaineLavoie" />
                    </Link>
                </Grid>
                <Grid display="flex" justifyContent="center" alignItems="center" size={{ xs: 10, lg: 8 }}>
                    <Typography alignContent={'center'} variant='h4' sx={{
                        display: { xs: 'inline-flex', md: 'none' }, mt: 0, WebkitTextStroke: "1px #CCCCCC", fontWeight: "bold"
                    }}>
                        {i18next.t('PublicReservation.title')}
                    </Typography>
                    <Typography alignContent={'center'} variant='h1' sx={{
                        display: { xs: 'none', md: 'inline-flex' }, mt: 0, WebkitTextStroke: "1px #CCCCCC", fontWeight: "bold"
                    }}>
                        {i18next.t('PublicReservation.title')}
                    </Typography>
                </Grid>
            </Grid>

            <Box sx={{
                position: 'absolute',
                px: { xs: 2, sm: 0 },
                left: { sm: '50%' },
                minWidth: { sm: '500px', md: '800px' },
                maxWidth: { sm: '950px' },
                transform: { sm: 'translate(-50%, 0%)' },
                height: '80vh',
                overflowY: 'auto',
            }}>
                <Grid container spacing={1} sx={{ border: 1, p: 2, borderRadius: 1, backgroundColor: '#FFFFFFDD', borderColor: '#CCCCCC' }}>
                    <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                        <DatePicker label={i18next.t('PublicReservation.arrivalDate')} slotProps={{ textField: { size: 'small', fullWidth: true } }}
                            format='YYYY-MM-DD' onChange={(newValue: any) => setArrivalDate(newValue.toDate())} value={moment(arrivalDate)} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.sleepCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setSleepCount(event.target.value)} onBlur={handleSleepCountBlur} value={sleepCount} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.adultCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setAdultCount(event.target.value)} onBlur={handleSleepCountBlur} value={adultCount} />
                    </Grid>
                    <Grid size={{ xs: 6, sm: 6, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.childCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setChildCount(event.target.value)} onBlur={handleSleepCountBlur} value={childCount} />
                    </Grid>

                    <Grid size={{ xs: 6, md: 3 }}>
                        <TextField id="rvType" select label={i18next.t('PublicReservation.rvType')} value={rvType}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setRvType(e.target.value)}>
                            <option value='rvTypeTrailer'>{i18next.t('PublicReservation.rvTypeTrailer')}</option>
                            <option value='rvTypeFifthwheel'>{i18next.t('PublicReservation.rvTypeFifthwheel')}</option>
                            <option value='rvTypeCampingCar'>{i18next.t('PublicReservation.rvTypeCampingCar')}</option>
                            <option value='rvTypeTentTrailer'>{i18next.t('PublicReservation.rvTypeTentTrailer')}</option>
                            <option value='rvTypeTent'>{i18next.t('PublicReservation.rvTypeTent')}</option>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 6, md: 3, xl: 3 }}>
                        <TextField disabled={rvType === 'rvTypeTent'} id="rvLength" select label={i18next.t('PublicReservation.rvLength')} value={rvLength}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setRvLength(e.target.value)}>
                            {rvSizes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <TextField id="services" select label={i18next.t('PublicReservation.services')} value={serviceType}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setServiceType(e.target.value)}>
                            <option value='service3'>{i18next.t('PublicReservation.service3')}</option>
                            <option value='service2'>{i18next.t('PublicReservation.service2')}</option>
                            <option value='service1'>{i18next.t('PublicReservation.service1')}</option>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <Box sx={{ textAlign: 'right', width: "100%" }}>
                            <Button variant="contained" onClick={handleSearch}>
                                <SearchIcon />
                            </Button>

                            {appSettings.campsiteMapImageUid &&
                                <Button variant="contained" color='info' sx={{ ml: 1 }} onClick={e => setShowMap(true)}>
                                    <MapIcon />
                                    {i18next.t('PublicReservation.sitePlan')}
                                </Button>
                            }
                        </Box>
                    </Grid>
                </Grid>

                {getMinimumSleepCount(arrivalDate) === 2 &&
                    <Box sx={{ width: "100%", border: 1, px: 1, py: "0.5px", borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#fab345DD', borderColor: '#e67e2299' }}>
                        <WarningIcon color='warning' sx={{ mr: 1, mt: '2px' }} />
                        <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{i18next.t('PublicReservation.msgMinimum2Days')}</Typography>
                    </Box>
                }
                {appSettings.reservationInfoMessage &&
                    <Box sx={{ width: "100%", border: 1, px: 1, py: "0.5px", borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#aed6f1DD', borderColor: '#3498db' }}>
                        <InfoIcon color="info" sx={{ mr: 1, mt: '2px' }} />
                        <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{appSettings.reservationInfoMessage}</Typography>
                    </Box>
                }
                {availableCampFields}
            </Box >
            <CampSiteMapModal open={showMap} imageUid={appSettings.campsiteMapImageUid} onAbort={() => { setShowMap(false); }} />
            <PublicReservationModal open={reservationSession != null ? true : false} reservationSession={reservationSession}
                onAbort={() => { setReservationSession(null); }} />
            {appSettings.campsiteLicenceNumber &&
                <Fab disableRipple={true} disableFocusRipple={true} variant="extended" size="small" sx={{ position: 'absolute', left: '10px', bottom: '10px' }}>
                    {appSettings.campsiteLicenceNumber}
                </Fab>
            }
            <Fab variant="extended" size="small" color='info' sx={{
                position: 'absolute', top: 16,
                right: 16,
                zIndex: 1000,
            }}
                onClick={e => changeLanguage(i18next.language === 'fr' ? 'en' : 'fr')}>
                {i18next.language === 'fr' ? 'EN' : 'FR'}
            </Fab>
        </Box >
    )
}