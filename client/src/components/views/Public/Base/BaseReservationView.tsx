import InfoIcon from '@mui/icons-material/Info';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import WarningIcon from '@mui/icons-material/Warning';
import { Box, Button, Fab, Link as MuiLink, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker } from '@mui/x-date-pickers';
import i18next from 'i18next';
import moment from 'moment';
import React, { FocusEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import request from '../../../../helpers/myAxios';
import { formatPrice } from '../../../../helpers/Tools';
import { ReservationAvailableResource, ReservationSession } from '../../../../types/Reservation';
import { ResourceType } from '../../../../types/Resource';
import useAppSettings from '../../../hooks/AppSettingsProvider';
import { useNotify } from '../../../hooks/NotifyProvider';
import { useScreenSize } from '../../../hooks/useScreenSize';
import PublicProductDescriptionDialog from '../PublicProductDescriptionDialog';
import PublicReservationModal from '../PublicReservationModal';

export default function PublicReservation() {

    const { appSettings } = useAppSettings();

    const screenSize = useScreenSize();
    /*const confirm = useConfirm();*/
    const notify = useNotify();

    const [resourceType, setResourceType] = React.useState<ResourceType | null>(null);
    const [startDate, setStartDate] = React.useState<Date>(new Date());
    const [reservationSession, setReservationSession] = React.useState<ReservationSession | null>(null);
    const [results, setResults] = React.useState<ReservationAvailableResource[]>([]);
    const [viewResource, setViewResource] = React.useState<ReservationAvailableResource | null>(null);

    const getMinimumDayCount = () => {
        return 1;
    };

    const [dayCount, setDayCount] = React.useState<number>(getMinimumDayCount());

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

    const handleSearch = () => {

        if (!startDate) {
            notify.error(i18next.t('PublicReservation.msgMustSelectArrivalDate'));
        }
        else if (!dayCount || dayCount < 0) {
            notify.error(i18next.t('PublicReservation.msgMustSelectSleepCount'));
        }
        else {
            const params = { resourceTypeId: resourceType?.id, startDate, dayCount };

            request().get('/api/public', { params }).then((res) => {
                if (res.data.length === 0)
                    notify.info(i18next.t('PublicReservation.msgNoResourceFound'));

                setResults(res.data);

            }).catch((err) => {
                if (err.response && err.response.status === 404)
                    setResults([]);
                else
                    notify.info(i18next.t('PublicReservation.msgNoResourceFound'));
            });
        }
    }
    const handleLock = (reservationAvailableResource: ReservationAvailableResource) => {
        setViewResource(null);
        const body = {
            startDate,
            dayCount,
            resourceId: reservationAvailableResource.id,
            pricingModelId: reservationAvailableResource.schedule_pricing_model_id,
            language: i18next.language
        };

        request().post('/api/public/lock/' + reservationAvailableResource.id, body).then((res) => {
            setReservationSession({ ...res.data, resource: reservationAvailableResource });
        }).catch((err) => {
            notify.error(i18next.t('PublicReservation.msgResourceLockFailed'));
        });
    }

    const availableCampFields = results.map(item =>
        <Box key={item.id} sx={{ width: "100%", border: 1, p: 1, borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#FFFFFFDD', borderColor: '#CCCCCC' }}>
            {item.image_uids && item.image_uids.length > 0 && <Box
                component="img"
                src={`/api/images/${item.image_uids[0]}`}
                sx={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px', mr: 1 }}
                onClick={() => setViewResource(item)}
            />
            }
            <MuiLink onClick={() => setViewResource(item)} display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px' }} >{item.name}</MuiLink>

            <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{item.description}</Typography>

            <Box sx={{ textAlign: 'right', flexGrow: 1, minWidth: '100px' }}>
                <Box sx={{ textAlign: 'right' }}>
                    <Typography variant='caption' sx={{ display: 'block', mt: '2px', pr: 1 }}>
                        {formatPrice(item.unitPrice) + i18next.t('PublicReservation.pricePerDay')}
                    </Typography>
                    {item.weekendPrice > 0 && (
                        <Typography variant='caption' sx={{ display: 'block', mt: '2px', pr: 1 }}>
                            {formatPrice(item.weekendPrice) + i18next.t('PublicReservation.pricePerWeekend')}
                        </Typography>
                    )}
                </Box>

            </Box>
            <Button sx={{ p: 0, m: 0, height: '40px', width: '30px', display: { xs: 'inline-flex', md: 'none' } }} variant="contained" size='small' color='info' onClick={e => handleLock(item)}><ShoppingCartCheckoutIcon /></Button>

            <Button sx={{ height: '40px', width: '90px', display: { xs: 'none', md: 'inline-flex' } }} variant="contained" size='small' color='info' onClick={e => handleLock(item)}>{i18next.t('PublicReservation.reserve')}</Button>
        </Box>
    );

    const handleSleepCountBlur = (e: FocusEvent<HTMLInputElement>) => {
        if (dayCount < getMinimumDayCount())
            setDayCount(getMinimumDayCount());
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
                        <img style={{ maxHeight: '100px', marginTop: '20px', marginLeft: '20px' }} src={'/api/images/' + appSettings.companyLogoImageUid} />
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
                <Grid container spacing={1} sx={{ border: 1, p: 2, borderRadius: 1, backgroundColor: '#FFFFFFBB', borderColor: '#CCCCCC' }}>
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Box>
                            <TextField id="services" select label={i18next.t('PublicReservation.resourceType')} value={resourceType ? resourceType.id : 'all'} variant="outlined"
                                slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setResourceType(e.target.value)}>
                                {
                                    [<option key={'all'} value={'all'}>{i18next.t('PublicReservation.allTypes')}</option>,
                                    appSettings.availableResourceTypes && appSettings.availableResourceTypes.length > 0 &&
                                    appSettings.availableResourceTypes.map((type) => (
                                        <option key={type.id} value={type.id}>{i18next.t(type.name)}</option>))]
                                }
                            </TextField>
                        </Box>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 7, md: 5 }}>
                        <DatePicker label={i18next.t('PublicReservation.startDate')} slotProps={{ textField: { size: 'small', fullWidth: true } }}
                            format='YYYY-MM-DD' onChange={(newValue: any) => setStartDate(newValue.toDate())} value={moment(startDate)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 5, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.dayCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setDayCount(event.target.value)} onBlur={handleSleepCountBlur} value={dayCount} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 12, xl: 12 }}>
                        <Box sx={{ textAlign: 'right', width: "100%" }}>
                            <Button variant="contained" onClick={handleSearch}>
                                <SearchIcon />
                            </Button>
                        </Box>
                    </Grid>
                </Grid>

                {getMinimumDayCount() === 2 &&
                    <Box sx={{ width: "100%", border: 2, px: 1, py: "0.5px", borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#fab345DD', borderColor: '#e67e2299' }}>
                        <WarningIcon sx={{ mr: 1 }} />
                        <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{i18next.t('PublicReservation.msgMinimum2Days')}</Typography>
                    </Box>
                }
                {appSettings.reservationInfoMessage &&
                    <Box sx={{ width: "100%", border: 2, px: 1, py: "0.5px", borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#aed6f1DD', borderColor: '#3498db' }}>
                        <InfoIcon sx={{ mr: 1 }} />
                        <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{appSettings.reservationInfoMessage}</Typography>
                    </Box>}

                {availableCampFields}
            </Box >
            <PublicReservationModal open={reservationSession != null ? true : false} reservationSession={reservationSession} onAbort={() => { setReservationSession(null); }} />
            <PublicProductDescriptionDialog resource={viewResource} onClose={() => setViewResource(null)} onReserve={(item) => handleLock(item)} />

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