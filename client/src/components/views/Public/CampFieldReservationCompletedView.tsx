import i18next from 'i18next';
import React, { useEffect } from 'react';

import logo from '../../../images/logo-only1.png';

import { Box, Button, Container, Grid2, Hidden, Paper, Typography } from '@mui/material';
import request from '../../../helpers/myAxios';
import { useNotify } from '../../Notify/NotifyProvider';

import { Reservation } from '../../../types/Reservation';

import { Email, Phone } from "@mui/icons-material";
import moment from 'moment';
import { Link, useSearchParams } from 'react-router-dom';


export default function PublicReservation() {

    const [reservation, setReservation] = React.useState<Reservation | null>(null);

    const [searchParams] = useSearchParams();
    const notify = useNotify();

    const reservation_session_id = searchParams.get("reservation_session_id");

    useEffect(() => {
        request().get('/api/campingfield/checkout-status', { params: { reservation_session_id: reservation_session_id } }).then((res) => {
            if (res.data.length === 0)
                notify.info(i18next.t('PublicReservation.msgReservationNotFound'));

            setReservation(res.data.reservation);

        }).catch((err) => {
            setReservation(null);
            notify.info(i18next.t('PublicReservation.msgReservationNotFound'));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reservation_session_id])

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
            <Grid2 container>
                <Grid2 size={{ xs: 12, md: 2, lg: 2 }} sx={{ maxWidth: 300 }} justifyContent="center" alignItems="center">
                    <Link to="https://campingdomainelavoie.com/">
                        <img style={{ margin: '20px', width: '100%', height: 'auto' }} src={logo} alt="CampingDomaineLavoie" />
                    </Link>
                </Grid2>
                <Grid2 display="flex" justifyContent="center" alignItems="center" size={{ xs: 12, md: 10, lg: 8 }}>
                    <Typography alignContent={'center'} display={'inline-flex'} variant='h1' sx={{ display: { xs: 'none', md: 'block' }, mt: 0 }}>{i18next.t('PublicReservation.title')}</Typography>
                    <Typography alignContent={'center'} display={'inline-flex'} variant='h4' sx={{ display: { xs: 'block', md: 'none' }, mt: 0 }}>{i18next.t('PublicReservation.title')}</Typography>
                </Grid2>
            </Grid2>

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
                                    {reservation?.resource.name}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.note") + ": "}</strong>
                                    {reservation?.resource.note}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.arrivalDate") + ": "}</strong>
                                    {reservation?.start_date && moment(reservation?.start_date).format("YYYY-MM-DD")}
                                </Typography>
                                <Typography>
                                    <strong>{i18next.t("PublicReservation.leavingDate") + ": "}</strong>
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
                                Imprimer la confirmation
                            </Button>
                            <Box sx={{ mt: 3, textAlign: "center", color: "text.secondary" }}>
                                <Typography>
                                    {i18next.t('PublicReservation.msgContactUs')}
                                </Typography>
                                <Typography>
                                    <Email sx={{ verticalAlign: "middle" }} />{" "}
                                    <a href="mailto:info@campingdomainelavoie.com" style={{ textDecoration: "none" }}>
                                        info@campingdomainelavoie.com
                                    </a>
                                </Typography>
                                <Typography>
                                    <Phone sx={{ verticalAlign: "middle" }} /> 1 (418) 321-2315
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
                        </Paper>
                    </Container>
                }
            </Box >
        </Box >
    )
}