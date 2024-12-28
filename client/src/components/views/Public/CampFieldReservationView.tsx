import i18next from 'i18next';
import React, { useEffect } from 'react';

import logo from '../../../images/logo-only1.png';

import { Box, Button, TextField, Typography } from '@mui/material';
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

export default function PublicReservation() {

    /*const screenSize = useScreenSize();
    const confirm = useConfirm();*/
    const notify = useNotify();

    const [arrivalDate, setArrivalDate] = React.useState<Date>(new Date());
    const [serviceType, setServiceType] = React.useState<'service2' | 'service3'>('service3');
    const [sleepCount, setSleepCount] = React.useState<number>(1);
    const [rvType, setRvType] = React.useState<'rvTypeTent' | 'rvTypeTentTrailer' | 'rvTypeTrailer' | 'rvTypeCampingCar'>('rvTypeTrailer');
    const [rvLengthType, setRvLengthType] = React.useState<'rvLength15' | 'rvLength25' | 'rvLength35' | 'rvLength50'>('rvLength25');

    const [reservationSession, setReservationSession] = React.useState<ReservationSession | null>(null);

    const [results, setResults] = React.useState<CampField[]>([]);


    useEffect(() => {
        setResults([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arrivalDate, serviceType, sleepCount, rvType, rvLengthType])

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
        <Box sx={{ width: "100%", border: 1, p: 1, borderRadius: 1, mt: 1, display: 'flex' }}>
            <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{item.name}</Typography>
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

    const validateNumber = (value: any): any => {
        if (value === "")
            return "";
        if (value <= 0)
            return 1;
        return value;
    }

    function handleReservation(arg0: boolean) {
        throw new Error('Function not implemented.');
    }

    return (
        <Box sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            /*backgroundImage: `url(${background})`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat'*/
        }}>
            <Grid container>
                <Grid size={{ xs: 12, md: 2, lg: 2 }} justifyContent="center" alignItems="center">
                    <Link to="https://campingdomainelavoie.com/">
                        <img style={{ margin: '20px', height: 120 }} src={logo} alt="CampingDomaineLavoie" />
                    </Link>
                </Grid>
                <Grid display="flex" justifyContent="center" alignItems="center" size={{ xs: 12, md: 10, lg: 8 }}>
                    <Typography alignContent={'center'} display={'inline-flex'} variant='h1' sx={{ mt: 0 }}>Réservation</Typography>
                </Grid>
            </Grid>

            <Box sx={{
                position: 'absolute',
                left: '50%',
                minWidth: '300px',
                maxWidth: '950px',
                transform: 'translate(-50%, 0%)'
            }}>
                <Grid container spacing={1} sx={{ border: 1, p: 2, borderRadius: 1 }}>
                    <Grid size={{ xs: 12, sm: 7, md: 5 }}>
                        <DatePicker label={i18next.t('PublicReservation.arrivalDate')} slotProps={{ textField: { size: 'small', fullWidth: true } }}
                            format='YYYY-MM-DD' onChange={(newValue: any) => setArrivalDate(newValue.toDate())} value={moment(arrivalDate)} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 5, md: 3 }}>
                        <TextField id="outlined-basic" label={i18next.t('PublicReservation.sleepCount')} variant="outlined" size='small' type='number'
                            fullWidth onChange={(event: any) => setSleepCount(validateNumber(event.target.value))} value={sleepCount} />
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
                        </Box>
                    </Grid>
                </Grid>

                {availableCampFields}

            </Box >

            <CampFieldReservationModal open={reservationSession != null ? true : false} reservationSession={reservationSession}
                onAbort={() => { setReservationSession(null); }} onSave={() => { handleReservation(false); }} />
        </Box >
    )
}