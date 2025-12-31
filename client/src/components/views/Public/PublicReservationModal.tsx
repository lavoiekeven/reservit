import CloseIcon from '@mui/icons-material/Close';
import InfoIcon from '@mui/icons-material/Info';
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, Grid2, IconButton, List, ListItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
/*import {
    EmbeddedCheckout,
    EmbeddedCheckoutProvider
} from '@stripe/react-stripe-js';*/
//import { loadStripe } from '@stripe/stripe-js';
import i18next from 'i18next';
import moment from 'moment';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import Markdown from 'react-markdown';
import { CreditCard, PaymentForm } from 'react-square-web-payments-sdk';
import { replacePlaceholders } from '../../../helpers/DocumentEditor';
import request from '../../../helpers/myAxios';
import { CampField } from '../../../types/CampField';
import { Customer, ReservationSession } from '../../../types/Reservation';
import { Resource } from '../../../types/Resource';
import useAppSettings from '../../hooks/AppSettingsProvider';
import { useNotify } from '../../hooks/NotifyProvider';
import useCountDownTimer from '../../hooks/useCountDownTimer';
import InvoiceDetails from '../../InvoiceDetails';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from './CampField/CampFieldServiceIcon';


export interface CheckoutFormProps {
    reservationSession: ReservationSession | null,
    customer: Customer | null
}

const SquareCheckoutForm = (props: CheckoutFormProps) => {

    const [squareInfo, setSquareInfo] = useState<any>(null);

    useEffect(() => {
        request().get('/api/square/public').then((res) => {
            setSquareInfo(res.data);
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!squareInfo?.applicationId || !squareInfo?.locationId)
        return null;

    return <Grid2 size={{ xs: 12 }} sx={{ p: 1, m: 0, }}>
        <Box sx={{ border: 1, p: 1, m: 0, borderRadius: 1, borderColor: 'grey.400', mb: 2 }}>
            <InvoiceDetails canEdit={false} invoice={props.reservationSession?.invoice} previewMode={false} />
        </Box>
        {squareInfo !== 'error' && squareInfo !== 'processed' &&
            <PaymentForm
                applicationId={squareInfo?.applicationId}
                cardTokenizeResponseReceived={async (squareToken, squareVerifiedBuyer) => {

                    return request().post('/api/public/pay', {
                        reservationSessionId: props.reservationSession?.id, customer: props.customer, squareToken, squareVerifiedBuyer
                    }).then((res) => {
                        setSquareInfo('processed');
                        const redirectUrl = window.location.origin + "/completed?reservation_session_id=" + props.reservationSession?.id;
                        window.location.href = redirectUrl;

                    }).catch((err) => {
                        setSquareInfo('error');
                        throw err;
                    }).finally(() => {
                    });
                }}
                locationId={squareInfo?.locationId}>
                <CreditCard buttonProps={{
                    css: {
                        backgroundColor: '#1976d2',
                        color: '#fff',
                        fontSize: '16px',
                        borderRadius: '6px',
                        padding: '12px',
                    },
                }} />
            </PaymentForm>
        }
    </Grid2>
}

{/*const StripeCheckoutForm = (props: CheckoutFormProps) => {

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
}*/}

interface CustomerFormProps {
    emailInput?: React.RefObject<HTMLInputElement | null>,
    firstNameInput?: React.RefObject<HTMLInputElement | null>,
    lastNameInput?: React.RefObject<HTMLInputElement | null>,
    phoneInput?: React.RefObject<HTMLInputElement | null>,
}

const CustomerForm = (props: CustomerFormProps) => {

    let firtName = '';
    let lastName = '';
    let phone = '';
    let email = '';
    if (import.meta.env.DEV) {
        // Development / debug mode
        firtName = 'John';
        lastName = 'Doe';
        phone = '123-456-7890';
        email = 'john.doe@example.com';
    }

    return <Grid2 size={{ xs: 12 }} sx={{ border: 1, p: 1, m: 0, borderRadius: 1, borderColor: 'grey.400' }}>

        <List dense sx={{ width: '100%' }}>
            <ListItem disableGutters sx={{ pt: 0 }}>
                <Typography variant='h6'>{i18next.t('PublicReservation.customerInfo')}</Typography>
            </ListItem>
            <ListItem disableGutters >
                <TextField defaultValue={firtName} id="first_name" inputRef={props.firstNameInput} label={i18next.t('PublicReservation.firstName')} variant="outlined" size='small' fullWidth required />
            </ListItem>
            <ListItem disableGutters >
                <TextField defaultValue={lastName} id="last_name" inputRef={props.lastNameInput} label={i18next.t('PublicReservation.lastName')} variant="outlined" size='small' fullWidth required />
            </ListItem>
            <ListItem disableGutters >
                <TextField defaultValue={phone} id="phone" inputRef={props.phoneInput} label={i18next.t('PublicReservation.phone')} variant="outlined" size='small' fullWidth required />
            </ListItem>
            <ListItem disableGutters >
                <TextField defaultValue={email} id="email" inputRef={props.emailInput} label={i18next.t('PublicReservation.email')} variant="outlined" size='small' fullWidth required />
            </ListItem>
        </List>
    </Grid2>
}

interface DetailsFormProps {
    reservationSession: ReservationSession | null
}

const DetailsForm = (props: DetailsFormProps) => {
    const { appSettings } = useAppSettings();
    const campField: CampField = props.reservationSession?.resource as CampField;

    const startDate = moment(props.reservationSession?.start_date).format("YYYY-MM-DD");

    const endDate = moment(props.reservationSession?.end_date).add(1, 'days').format("YYYY-MM-DD");
    const sleepCount = moment(props.reservationSession?.end_date).diff(moment(props.reservationSession?.start_date), 'days') + 1;

    const warnings: any[] = [];
    if (props.reservationSession?.pricing_model) {
        if (props.reservationSession?.pricing_model.require_weekend_pair_booking) {
            warnings.push(
                <Tooltip title={i18next.t('PublicReservation.pairWeekendBooking')} color='warning' arrow>
                    <IconButton sx={{ p: 0, pl: 1, m: 0 }}>
                        <InfoIcon color='warning' />
                    </IconButton>
                </Tooltip>);
        }
        else if (props.reservationSession?.pricing_model.require_full_weekend_booking) {
            warnings.push(
                <Tooltip title={i18next.t('PublicReservation.fullWeekendBooking')} arrow>
                    <IconButton sx={{ p: 0, pl: 1, m: 0 }}>
                        <InfoIcon color='warning' />
                    </IconButton>
                </Tooltip>);
        }
    }

    return (
        <Grid2 size={{ xs: 12 }} sx={{ border: 1, p: 1, m: 0, borderRadius: 1, borderColor: 'grey.400' }}>
            <List dense sx={{ width: '100%' }}>
                <ListItem disableGutters sx={{ pt: 0 }}>
                    <Typography variant='h6'>{i18next.t('PublicReservation.reservationDetails')}</Typography>
                </ListItem>

                <Divider sx={{ mb: 2 }} />

                {props.reservationSession?.warning == 'weekend_pair_booking' &&
                    <ListItem disableGutters sx={{ pt: 0 }}>
                        <Alert severity="warning" sx={{ py: 0, width: '100%' }}>{i18next.t('PublicReservation.pairWeekendBooking')}</Alert>
                    </ListItem>
                }
                {props.reservationSession?.warning == 'full_weekend_booking' &&
                    <ListItem disableGutters sx={{ pt: 0 }}>
                        <Alert severity="warning" sx={{ py: 0, width: '100%' }}>{i18next.t('PublicReservation.fullWeekendBooking')}</Alert>
                    </ListItem>
                }
                <ListItem disableGutters sx={{ px: 1 }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t('PublicReservation.resourceName') + " : "}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant='body1'>{campField?.name}</Typography>
                    </Stack>
                </ListItem>

                <ListItem disableGutters sx={{ px: 1 }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t(appSettings.reservationType === 'campingField' ? 'PublicReservation.arrivalDate' : 'PublicReservation.startDate') + " : "}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant='body1' sx={{}}>{startDate}</Typography>
                    </Stack>
                </ListItem>

                <ListItem disableGutters sx={{ px: 1 }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t(appSettings.reservationType === 'campingField' ? 'PublicReservation.leavingDate' : 'PublicReservation.endDate') + " : "}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant='body1' sx={{}}>{endDate}</Typography>
                    </Stack>
                </ListItem>


                {appSettings.reservationType === 'campingField' &&
                    <ListItem disableGutters sx={{ px: 1 }}>
                        <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                            <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t('PublicReservation.adultCount') + " :"}</Typography>
                            <Box sx={{ flexGrow: 1 }} />
                            <Typography variant='body1' sx={{}}>{props.reservationSession?.adult_count}</Typography>
                        </Stack>
                    </ListItem>
                }
                {appSettings.reservationType === 'campingField' &&
                    <ListItem disableGutters sx={{ px: 1 }}>
                        <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                            <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t('PublicReservation.childCount') + " :"}</Typography>
                            <Box sx={{ flexGrow: 1 }} />
                            <Typography variant='body1' sx={{}}>{props.reservationSession?.child_count}</Typography>
                        </Stack>
                    </ListItem>
                }


                <ListItem disableGutters sx={{ px: 1 }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t(appSettings.reservationType === 'campingField' ? 'PublicReservation.sleepCount' : 'PublicReservation.dayCount') + " :"}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant='body1' sx={{}}>{sleepCount}</Typography>
                        {warnings}
                    </Stack>
                </ListItem>


                {appSettings.reservationType === 'campingField' && [
                    <ListItem disableGutters sx={{ px: 1 }}>
                        <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                            <Typography display='inline' variant='button' sx={{ fontWeight: 'bold' }}>{i18next.t('PublicReservation.services') + " : "}</Typography>
                            <Box sx={{ flexGrow: 1 }} />
                            {getElectricityIcon(campField)}
                            {getWaterIcon(campField)}
                            {getSewersIcon(campField)}
                        </Stack>
                    </ListItem>
                ]}

                <Divider sx={{ mt: 2 }} />
            </List>

            <InvoiceDetails canEdit={false} invoice={props.reservationSession?.invoice} previewMode={true} />
        </Grid2>
    )
};

export interface PublicReservationModalProps {
    open?: boolean,
    onAbort?: () => void,
    reservationSession: ReservationSession | null
}

const PublicReservationModal = (props: PublicReservationModalProps) => {
    const { appSettings } = useAppSettings();

    const emailInput = useRef<HTMLInputElement>(null);
    const firstNameInput = useRef<HTMLInputElement>(null);
    const lastNameInput = useRef<HTMLInputElement>(null);
    const phoneInput = useRef<HTMLInputElement>(null);

    const [expirationTime, sessionExpired] = useCountDownTimer(props.reservationSession?.expiration_date);

    const notify = useNotify();

    const [customer, setCustomer] = useState<Customer | null>(null);
    const [consent, setConsent] = useState<boolean>(false);
    const [activeScreen, setActiveScreen] = useState<'details' | 'customer' | 'consent' | 'pay'>('details');

    useEffect(() => {
        setCustomer(null);
        setConsent(false);
        setActiveScreen('details');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.reservationSession])

    useEffect(() => {
        if (sessionExpired && props.onAbort)
            props.onAbort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionExpired])

    const validateEmail = (email: string) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    };

    function formatToE164(phone: string): string {
        // Retire tout sauf les chiffres
        let digits = phone.replace(/\D/g, '');

        // Si le numéro commence par 1 (code pays US/CA), on garde
        // Sinon on ajoute le 1 par défaut
        if (digits.length === 10)
            digits = '1' + digits;
        else if (digits.length === 11 && digits.startsWith('1')) { /*OK*/ }
        else
            return phone;

        return `+${digits}`;
    }

    const validatePhone = (phone: string) => {
        const regex = /^(?:\+?1\s*[-.]?\s*)?(?:\(?\d{3}\)?|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}$/;
        //const regex = /^(\+?1)?[-. ]?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
        return regex.test(phone);
    };

    const handleNext = (e: React.FormEvent | null) => {
        if (activeScreen === 'details')
            setActiveScreen('customer');
        else if (activeScreen === 'customer') {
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
                const customer = {
                    email: emailInput.current!.value,
                    first_name: firstNameInput.current!.value,
                    last_name: lastNameInput.current!.value,
                    phone: formatToE164(phoneInput.current!.value)
                }
                setCustomer(customer);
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
                    customer,
                    policy: markdown_content
                }).then((res) => {
                    setActiveScreen('pay');
                });
            }
        }
    }

    const handlePrev = (e: React.FormEvent | null) => {
        if (activeScreen === 'customer')
            setActiveScreen('details');
        else if (activeScreen === 'consent')
            setActiveScreen('customer');
        else if (activeScreen === 'pay')
            setActiveScreen('consent');
    }

    let markdown_content = i18next.language === 'fr' ? props.reservationSession?.policy?.markdown_content.fr : props.reservationSession?.policy?.markdown_content.en;
    if (activeScreen === 'consent' && markdown_content && customer && props.reservationSession) {
        markdown_content = replacePlaceholders(markdown_content, {
            reservationSession: { ...props.reservationSession, customer: customer },
            resource: props.reservationSession?.resource as Resource,
            info: appSettings
        });
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth={activeScreen === 'consent' ? 'md' : 'sm'}>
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
                        <CustomerForm emailInput={emailInput} firstNameInput={firstNameInput} lastNameInput={lastNameInput} phoneInput={phoneInput} />
                    }

                    {activeScreen === 'details' &&
                        <DetailsForm reservationSession={props.reservationSession} />
                    }

                    {activeScreen === 'consent' &&
                        <Grid2 size={12}>
                            <Markdown>{markdown_content}</Markdown>
                            <FormControlLabel sx={{ pt: 2 }} control={<Checkbox checked={consent} onChange={e => setConsent(e.target.checked)} size='small' />} label={i18next.t('PublicReservation.consent')} />
                        </Grid2>
                    }

                    {activeScreen === 'pay' &&
                        <Grid2 size={12}>
                            {/*appSettings.paymentPlatform === 'stripe' &&
                                <StripeCheckoutForm reservationSession={props.reservationSession} customer={customer} />
                            */}

                            {appSettings.paymentPlatform === 'square' &&
                                <SquareCheckoutForm reservationSession={props.reservationSession} customer={customer} />
                            }
                        </Grid2>
                    }
                </Grid2>
            </DialogContent>
            <DialogActions>
                {activeScreen !== 'details' &&
                    <Button variant='outlined' color='primary' onClick={handlePrev}>{<Trans i18nKey='Buttons.back' />}</Button>
                }

                {(activeScreen === 'customer' || activeScreen === 'details') &&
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
