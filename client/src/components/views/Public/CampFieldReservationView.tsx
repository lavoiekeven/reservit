import i18next from 'i18next';
import React, { useEffect, FocusEvent } from 'react';

import logo from '../../../images/logo-only1.png';

import { Box, Button, IconButton, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker } from '@mui/x-date-pickers';
import moment from 'moment';
import request from '../../../helpers/myAxios';
import { useNotify } from '../../Notify/NotifyProvider';

import SearchIcon from '@mui/icons-material/Search';
import { CampField } from '../../../types/CampField';

import { Link } from 'react-router-dom';
import { ReservationSession } from '../../../types/Reservation';
import CampFieldReservationModal from './CampFieldReservationModal';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from './CampFieldServiceIcon';

import MapIcon from '@mui/icons-material/Map';
import CampSiteMapModal from '../../CampSiteMapModal';

import background from '../../../images/background2.png';

export default function PublicReservation() {

    /*const screenSize = useScreenSize();
    const confirm = useConfirm();*/
    const notify = useNotify();

    const [showMap, setShowMap] = React.useState<boolean>(false);
    const [arrivalDate, setArrivalDate] = React.useState<Date>(new Date());
    const [serviceType, setServiceType] = React.useState<'service2' | 'service3'>('service3');

    const [rvType, setRvType] = React.useState<'rvTypeTent' | 'rvTypeTentTrailer' | 'rvTypeTrailer' | 'rvTypeCampingCar'>('rvTypeTrailer');
    const [rvLengthType, setRvLengthType] = React.useState<'rvLength15' | 'rvLength25' | 'rvLength35' | 'rvLength50'>('rvLength25');

    const [reservationSession, setReservationSession] = React.useState<ReservationSession | null>(null);

    const [results, setResults] = React.useState<CampField[]>([]);

    const getMinimumSleepCount = (date: Date) => {

        if (moment(date).day() === 5 || moment(date).day() === 6)
            return 2;
        return 1;
    };

    const [sleepCount, setSleepCount] = React.useState<number>(getMinimumSleepCount(new Date()));

    useEffect(() => {
        if ((sleepCount as any) !== '') {
            if (sleepCount < getMinimumSleepCount(arrivalDate)) {
                setSleepCount(getMinimumSleepCount(arrivalDate));
            }
        }

        setResults([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arrivalDate, sleepCount])

    useEffect(() => {
        setResults([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceType, rvType, rvLengthType])

    const handleSearch = () => {

        if (!arrivalDate) {
            notify.error(i18next.t('PublicReservation.msgMustSelectArrivalDate'));
        }
        else if (!sleepCount || sleepCount < 0) {
            notify.error(i18next.t('PublicReservation.msgMustSelectSleepCount'));
        }
        else {
            let params = { type: 'campingField', arrivalDate, serviceType, sleepCount, rvType, rvLengthType };

            request().get('/api/campingfield', { params }).then((res) => {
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
        let body = { arrivalDate, serviceType, sleepCount, rvType, rvLengthType, campField };

        request().post('/api/campingfield/lock/' + campField.id, body).then((res) => {
            setReservationSession({ ...res.data, resource: campField });
        }).catch((err) => {
            notify.error(i18next.t('PublicReservation.msgLockFailed'));
        });
    }

    const availableCampFields = results.map(item =>
        <Box key={item.id} sx={{ width: "100%", border: 1, p: 1, borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#FFFFFF99' }}>
            <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: { md: "200px" } }}>{item.name}</Typography>
            {getElectricityIcon(item)}
            {getWaterIcon(item)}
            {getSewersIcon(item)}

            <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{item.description}</Typography>
            <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', pr: 1 }}>{item.unitPrice + i18next.t('PublicReservation.pricePerDay')}</Typography>
                <Button variant="outlined" size='small' onClick={e => handleLock(item)}>{i18next.t('PublicReservation.reserve')}</Button>
            </Box>
        </Box>
    );

    const handleSleepCountBlur = (e: FocusEvent<HTMLInputElement>) => {
        if (!sleepCount)
            setSleepCount(getMinimumSleepCount(arrivalDate));
    };

    return (
        <Box sx={{
            width: '100%',
            height: '100%',
            backgroundImage: `url(${background})`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat'
        }}>
            <Grid container>
                <Grid size={{ xs: 2, lg: 2 }} sx={{ maxWidth: { xs: 150, md: 300 } }} justifyContent="center" alignItems="center">
                    <Link to="https://campingdomainelavoie.com/">
                        <img style={{ margin: '20px', width: '100%', height: 'auto' }} src={logo} alt="CampingDomaineLavoie" />
                    </Link>
                </Grid>
                <Grid display="flex" justifyContent="center" alignItems="center" size={{ xs: 10, lg: 8 }}>
                    <Typography alignContent={'center'} variant='h3' sx={{ display: { xs: 'inline-flex', md: 'none' }, mt: 0 }}>{i18next.t('PublicReservation.title')}</Typography>
                    <Typography alignContent={'center'} variant='h1' sx={{ display: { xs: 'none', md: 'inline-flex' }, mt: 0 }}>{i18next.t('PublicReservation.title')}</Typography>
                </Grid>
            </Grid>

            <Box sx={{
                position: 'absolute',
                px: { xs: 2, sm: 0 },
                left: { sm: '50%' },
                minWidth: { sm: '500px' },
                maxWidth: { sm: '950px' },
                transform: { sm: 'translate(-50%, 0%)' }
            }}>
                <Grid container spacing={1} sx={{ border: 1, p: 2, borderRadius: 1, backgroundColor: '#FFFFFF99' }}>
                    <Grid size={{ xs: 12, sm: 7, md: 5 }}>
                        <DatePicker label={i18next.t('PublicReservation.arrivalDate')} slotProps={{ textField: { size: 'small', fullWidth: true } }}
                            format='YYYY-MM-DD' onChange={(newValue: any) => setArrivalDate(newValue.toDate())} value={moment(arrivalDate)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 5, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.sleepCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setSleepCount(event.target.value)} onBlur={handleSleepCountBlur} value={sleepCount} />
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                        <TextField id="services" select label={i18next.t('PublicReservation.services')} value={serviceType}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setServiceType(e.target.value)}>
                            <option value='service3'>{i18next.t('PublicReservation.service3')}</option>
                            <option value='service2'>{i18next.t('PublicReservation.service2')}</option>
                            <option value='service1'>{i18next.t('PublicReservation.service1')}</option>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                        <TextField id="rvType" select label={i18next.t('PublicReservation.rvType')} value={rvType}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setRvType(e.target.value)}>
                            <option value='rvTypeTrailer'>{i18next.t('PublicReservation.rvTypeTrailer')}</option>
                            <option value='rvTypeCampingCar'>{i18next.t('PublicReservation.rvTypeCampingCar')}</option>
                            <option value='rvTypeTentTrailer'>{i18next.t('PublicReservation.rvTypeTentTrailer')}</option>
                            <option value='rvTypeTent'>{i18next.t('PublicReservation.rvTypeTent')}</option>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 5 }}>
                        <TextField id="rvLength" select label={i18next.t('PublicReservation.rvLength')} value={rvLengthType}
                            slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={(e: any) => setRvLengthType(e.target.value)}>
                            <option value='rvLength15'>{i18next.t('PublicReservation.rvLength15')}</option>
                            <option value='rvLength25'>{i18next.t('PublicReservation.rvLength25')}</option>
                            <option value='rvLength35'>{i18next.t('PublicReservation.rvLength35')}</option>
                            <option value='rvLength50'>{i18next.t('PublicReservation.rvLength50')}</option>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Box sx={{ textAlign: 'right', width: "100%" }}>
                            <Button variant="contained" onClick={handleSearch}>
                                <SearchIcon />
                            </Button>

                            <IconButton sx={{ border: 1, ml: 1, borderRadius: 1 }} onClick={e => setShowMap(true)}>
                                <MapIcon color='info' />
                            </IconButton>
                        </Box>
                    </Grid>
                </Grid>

                {getMinimumSleepCount(arrivalDate) === 2 &&
                    <Box sx={{ width: "100%", border: 2, p: 1, borderRadius: 1, mt: 1, display: 'flex', backgroundColor: '#fab34599' }}>
                        <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{i18next.t('PublicReservation.msgMinimum2Days')}</Typography>
                    </Box>
                }

                {availableCampFields}

            </Box >
            <CampSiteMapModal open={showMap} onAbort={() => { setShowMap(false); }} />
            <CampFieldReservationModal open={reservationSession != null ? true : false} reservationSession={reservationSession}
                onAbort={() => { setReservationSession(null); }} />
        </Box >
    )
}