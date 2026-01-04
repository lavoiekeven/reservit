import { Email, Phone } from "@mui/icons-material";
import { Box, Button, CircularProgress, Container, Grid2 as Grid, Paper, Typography } from '@mui/material';
import i18next from 'i18next';
import moment from 'moment';
import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import request from '../../../helpers/myAxios';
import { Reservation } from '../../../types/Reservation';
import { useNotify } from '../../hooks/NotifyProvider';
import useAppSettings from '../../hooks/AppSettingsProvider';

export default function PublicReservationCompletedView() {

    const { appSettings } = useAppSettings();
    const [reservation, setReservation] = React.useState<Reservation | null>(null);

    const [searchParams] = useSearchParams();
    const notify = useNotify();

    const reservation_session_id = searchParams.get("reservation_session_id");

    const checkStatus = () => {
        request().get('/api/public/checkout-status', { params: { reservation_session_id: reservation_session_id } }).then((res) => {
            if (res.data.reservation?.id) {
                if (res.data.length === 0)
                    notify.info(i18next.t('PublicReservation.msgReservationNotFound'));

                setReservation(res.data.reservation);
            }
            else {
                setTimeout(() => {
                    checkStatus();
                }, 2000);
            }

        }).catch((err) => {
            setReservation(null);
        });
    }

    useEffect(() => {
        checkStatus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reservation_session_id, searchParams])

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
                left: '50%',
                minWidth: '400px',
                maxWidth: '950px',
                transform: 'translate(-50%, 0%)'
            }}>
                {reservation &&
                    <Container >
                        <Paper elevation={3} sx={{ maxWidth: 500, p: 3, textAlign: "center", borderRadius: 2 }}>
                            <Typography variant="h4" color="primary" gutterBottom>
                                {i18next.t('PublicReservation.msgThanksForReservation')}
                            </Typography>
                            <Typography variant="body1" sx={{ mb: 2 }}>
                                {i18next.t('PublicReservation.msgSuccessReservation')}
                            </Typography>
                            <Box sx={{ textAlign: "left", mt: 2 }}>
                                <Typography variant="h6" gutterBottom sx={{ borderBottom: 1 }}>
                                    {i18next.t('PublicReservation.reservationDetails')}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.referenceNumber") + ": "}</strong>
                                    {reservation?.ref}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.location") + ": "}</strong>
                                    {reservation?.resource?.name}
                                </Typography>
                                {reservation?.resource?.note && reservation?.resource?.note != 'null' && <Typography>
                                    <strong>{i18next.t("PublicReservation.note") + ": "}</strong>
                                    {reservation.resource.note}
                                </Typography>}
                                <Typography>
                                    <strong>{i18next.t(appSettings.reservationType === 'campingField' ? "PublicReservation.arrivalDate" : "PublicReservation.startDate") + ": "}</strong>
                                    {reservation?.start_date && moment(reservation?.start_date).format("YYYY-MM-DD")}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t(appSettings.reservationType === 'campingField' ? "PublicReservation.leavingDate" : "PublicReservation.endDate") + ": "}</strong>
                                    {reservation?.start_date && moment(reservation?.end_date).add(1, 'days').format("YYYY-MM-DD")}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.email") + ": "}</strong>
                                    {reservation?.customer?.email}
                                </Typography>
                            </Box>
                            <Button
                                variant="contained"
                                color="primary"
                                sx={{ mt: 3 }}
                                onClick={() => window.print()}
                            >
                                {i18next.t('PublicReservation.printConfirmation')}
                            </Button>
                            <Box sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
                                <Typography>
                                    {i18next.t('PublicReservation.msgContactUs')}
                                </Typography>
                                <Typography>
                                    <Email sx={{ verticalAlign: "middle" }} />{" "}
                                    <a href={"mailto:" + appSettings.companyEmail} style={{ textDecoration: "none" }}>
                                        {appSettings.companyEmail}
                                    </a>
                                </Typography>
                                <Typography>
                                    <Phone sx={{ verticalAlign: "middle" }} /> {appSettings.companyPhone}
                                </Typography>
                            </Box>
                        </Paper>
                    </Container>}
                {!reservation &&
                    <Container >
                        <Paper elevation={3} sx={{ p: 3, textAlign: "center", borderRadius: 2 }}>
                            <Typography variant="h6" color="error" gutterBottom>
                                {i18next.t('PublicReservation.msgReservationNotYetProcessed')}
                            </Typography>
                            <CircularProgress />
                        </Paper>
                    </Container>
                }
            </Box >
        </Box >
    )
}