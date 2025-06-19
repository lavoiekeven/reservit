import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2, IconButton, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useCallback, useRef, useState } from 'react';
import request from '../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { Customer, ReservationSession } from '../../../types/Reservation';
import { Resource } from '../../../types/Resource';
import { useNotify } from '../../Notify/NotifyProvider';

import {
    EmbeddedCheckout,
    EmbeddedCheckoutProvider
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CampField } from '../../../types/CampField';
import useCountDownTimer from '../../hooks/useCountDownTimer';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from './CampField/CampFieldServiceIcon';

import CloseIcon from '@mui/icons-material/Close';
import Markdown from 'react-markdown';
import { formatPrice } from '../../../helpers/ResourceConverter';
import { Info } from '../../../types/Info';
import { replacePlaceholders } from '../../../helpers/DocumentEditor';


export interface CheckoutFormProps {
    reservationSession: ReservationSession | null,
    customer: Customer | null
}

const CheckoutForm = (props: CheckoutFormProps) => {

    const [stripePromise, setStripePromise] = useState<any>(null);

    useEffect(() => {
        request().get('/api/stripe/public_key').then((res) => {
            setStripePromise(loadStripe(res.data.publicKey));
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const urlOrigin = window.location.origin;

    const fetchClientSecret = useCallback(() => {
        return request().post('/api/public/checkout', { reservationSession: props.reservationSession, customer: props.customer, redirectUrl: urlOrigin + "/completed" }).then((res) => {
            return res.data.clientSecret;
        }).catch((err) => {
            throw err;
        });

    }, [props, urlOrigin]);

    const options = { fetchClientSecret };

    if (!props.customer)
        return null;

    return (
        <div id="checkout">
            <EmbeddedCheckoutProvider stripe={stripePromise} options={options} >
                <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
        </div>
    )
}

export interface PublicReservationModalProps {
    open?: boolean,
    onSave?: (object: Resource) => void,
    onAbort?: () => void,
    reservationSession: ReservationSession | null
    info: Info
}

const PublicReservationModal = (props: PublicReservationModalProps) => {

    let emailInput = useRef<HTMLInputElement>(null);
    let firstNameInput = useRef<HTMLInputElement>(null);
    let lastNameInput = useRef<HTMLInputElement>(null);
    let phoneInput = useRef<HTMLInputElement>(null);

    let [expirationTime, sessionExpired] = useCountDownTimer(props.reservationSession?.expiration_date);

    const notify = useNotify();

    const [customer, setCustomer] = useState<Customer | null>(null);
    const [consent, setConsent] = useState<boolean>(false);
    const [activeScreen, setActiveScreen] = useState<'customer' | 'consent' | 'pay'>('customer');

    useEffect(() => {
        setCustomer(null);
        setConsent(false);
        setActiveScreen('customer');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    useEffect(() => {
        if (sessionExpired && props.onAbort)
            props.onAbort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionExpired])

    const validateEmail = (email: string) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    };

    const validatePhone = (phone: string) => {
        const regex = /^(\+?1)?[-. ]?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
        return regex.test(phone);
    };

    const handleNext = (e: React.FormEvent | null) => {
        if (activeScreen === 'customer') {
            if (!emailInput.current?.value)
                notify.error(i18next.t('PublicReservation.msgMustSelectEmail'));
            else if (!validateEmail(emailInput.current?.value))
                notify.error(i18next.t('PublicReservation.msgInvalidtEmail'));
            else if (!firstNameInput.current?.value)
                notify.error(i18next.t('PublicReservation.msgMustSelectFirstName'));
            else if (!lastNameInput.current?.value)
                notify.error(i18next.t('PublicReservation.msgMustSelectLastName'));
            else if (!phoneInput.current?.value)
                notify.error(i18next.t('PublicReservation.msgMustSelectPhone'));
            else if (!validatePhone(phoneInput.current?.value))
                notify.error(i18next.t('PublicReservation.msgInvalidPhone'));
            else {
                setCustomer({
                    email: emailInput.current!.value,
                    first_name: firstNameInput.current!.value,
                    last_name: lastNameInput.current!.value,
                    phone: phoneInput.current!.value
                });
                if (props.reservationSession?.policy?.markdown_content) {
                    setActiveScreen('consent');
                }
                else
                    setActiveScreen('pay');
            }
        }
        else if (activeScreen === 'consent') {
            if (!consent)
                notify.error(i18next.t('PublicReservation.msgMustAcceptConsent'));
            else {
                request().post('/api/public/approvepolicy', {
                    reservationSessionId: props.reservationSession?.id,
                    policy: markdown_content
                }).then((res) => {
                    setActiveScreen('pay');
                });
            }
        }
    }

    const handlePrev = (e: React.FormEvent | null) => {
        if (activeScreen === 'consent')
            setActiveScreen('customer');
        else if (activeScreen === 'pay')
            setActiveScreen('consent');
    }

    const startDate = moment(props.reservationSession?.start_date).format("YYYY-MM-DD");
    const endDate = moment(props.reservationSession?.end_date).add(1, 'days').format("YYYY-MM-DD");
    const sleepCount = moment(props.reservationSession?.end_date).diff(moment(props.reservationSession?.start_date), 'days') + 1;
    const campField: CampField = props.reservationSession?.resource as CampField;
    let price = campField?.unitPrice ?? 0;
    price *= sleepCount;

    let markdown_content = i18next.language === 'fr' ? props.reservationSession?.policy?.markdown_content.fr : props.reservationSession?.policy?.markdown_content.en;
    if (activeScreen === 'consent' && markdown_content && customer && props.reservationSession) {
        markdown_content = replacePlaceholders(markdown_content, {
            reservationSession: { ...props.reservationSession, customer: customer },
            resource: props.reservationSession?.resource as Resource,
            info: props.info
        });
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">
                <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                    {i18next.t('PublicReservation.titleCheckout')}
                    <Typography display={'inline-flex'} variant='subtitle1' sx={{ ml: 2 }}>{" (" + i18next.t('PublicReservation.remainingTime') + " : " + expirationTime + ')'}</Typography>
                    <Box style={{ flexGrow: 1 }} />
                    <IconButton onClick={props.onAbort}>
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>
            <DialogContent sx={{ width: '100%', pt: 2 }}>
                <Grid2 container spacing={1}>
                    {activeScreen === 'customer' &&
                        <Grid2 size={{ xs: 12, sm: 7 }} sx={{ border: 1, p: 1, borderRadius: 1 }}>
                            <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{i18next.t('PublicReservation.customerInfo')}</Typography>
                            <TextField /*defaultValue='dafdsa'*/ id="first_name" inputRef={firstNameInput} label={i18next.t('PublicReservation.firstName')} variant="outlined" sx={{ mt: 1 }} size='small' fullWidth required />
                            <TextField /*defaultValue='dafdsa'*/ id="last_name" inputRef={lastNameInput} label={i18next.t('PublicReservation.lastName')} variant="outlined" sx={{ mt: 1 }} size='small' fullWidth required />
                            <TextField /*defaultValue='1234567891'*/ id="phone" inputRef={phoneInput} label={i18next.t('PublicReservation.phone')} variant="outlined" sx={{ mt: 1 }} size='small' fullWidth required />
                            <TextField /*defaultValue='dafdsa@dasd.ca'*/ id="email" inputRef={emailInput} label={i18next.t('PublicReservation.email')} variant="outlined" sx={{ mt: 1 }} size='small' fullWidth required />
                        </Grid2>
                    }

                    {activeScreen === 'customer' &&
                        <Grid2 size={{ xs: 12, sm: 5 }} sx={{ border: 1, p: 1, borderRadius: 1 }}>
                            <Typography variant='h6' sx={{ borderBottom: 1 }}>{i18next.t('PublicReservation.reservationDetails')}</Typography>
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t('PublicReservation.resourceName') + " : " + campField?.name}</Typography>
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t(props.info.reservationType === 'campingField' ? 'PublicReservation.arrivalDate' : 'PublicReservation.startDate') + " : " + startDate}</Typography>
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t(props.info.reservationType === 'campingField' ? 'PublicReservation.leavingDate' : 'PublicReservation.endDate') + " : " + endDate}</Typography>
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t(props.info.reservationType === 'campingField' ? 'PublicReservation.sleepCount' : 'PublicReservation.dayCount') + " : " + sleepCount}</Typography>
                            {props.info.reservationType === 'campingField' && [
                                <Typography display='inline' variant='body1' sx={{ pt: 1 }}>{i18next.t('PublicReservation.services') + " : "}</Typography>,
                                getElectricityIcon(campField),
                                getWaterIcon(campField),
                                getSewersIcon(campField)
                            ]}
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t('PublicReservation.unitPrice') + " : " + formatPrice(campField?.unitPrice) + "$"}</Typography>
                            <Typography variant='body1' sx={{ pt: 1 }}>{i18next.t('PublicReservation.totalPrice') + " : " + formatPrice(price) + "$ +Taxes"}</Typography>
                        </Grid2>
                    }

                    {activeScreen === 'consent' &&
                        <Grid2 size={12}>
                            <Markdown>{markdown_content}</Markdown>
                            <FormControlLabel sx={{ pt: 2 }} control={<Checkbox checked={consent} onChange={e => setConsent(e.target.checked)} size='small' />} label={i18next.t('PublicReservation.consent')} />
                        </Grid2>
                    }

                    {activeScreen === 'pay' &&
                        <Grid2 size={12}>
                            <CheckoutForm reservationSession={props.reservationSession} customer={customer} />
                        </Grid2>
                    }
                </Grid2>
            </DialogContent>
            <DialogActions>
                {activeScreen !== 'customer' &&
                    <Button variant='outlined' color='primary' onClick={handlePrev}>{<Trans i18nKey='Buttons.back' />}</Button>
                }

                {activeScreen === 'customer' &&
                    <Button variant='contained' color='primary' onClick={handleNext}>{<Trans i18nKey='Buttons.next' />}</Button>
                }

                {activeScreen === 'consent' &&
                    <Button disabled={!consent} variant='contained' color='primary' onClick={handleNext}>{<Trans i18nKey='Buttons.confirm' />}</Button>
                }
            </DialogActions>
        </Dialog >
    )
}

export default PublicReservationModal
