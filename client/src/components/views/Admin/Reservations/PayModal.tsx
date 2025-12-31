import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, MenuItem, TextField } from '@mui/material';
import Decimal from 'decimal.js';
import i18next from 'i18next';
import React, { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import { CreditCard, PaymentForm } from 'react-square-web-payments-sdk';
import request from '../../../../helpers/myAxios';
import { PaymentSource } from '../../../../types/Reservation';
import useAppSettings from '../../../hooks/AppSettingsProvider';

export interface SquareCheckoutForm {
    onPayment: (data: { squareToken: any, squareVerifiedBuyer: any }) => void,
}

const SquareCheckoutForm = (props: SquareCheckoutForm) => {

    const [squareInfo, setSquareInfo] = useState<any>(null);

    useEffect(() => {
        request().get('/api/square/public').then((res) => {
            console.log(res.data);
            setSquareInfo(res.data);
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!squareInfo?.applicationId || !squareInfo?.locationId)
        return null;

    return (
        <PaymentForm
            applicationId={squareInfo?.applicationId}
            cardTokenizeResponseReceived={async (squareToken, squareVerifiedBuyer) => {
                props.onPayment({ squareToken, squareVerifiedBuyer });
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
        </PaymentForm>);
}

type Props = {
    invoiceId: string,
    reservationId: string,
    open: boolean,
    amount: number,
    onClose: () => void,
    onPaymentAdded: () => void
};

const PayModal = (props: Props) => {

    const { appSettings } = useAppSettings();

    const [source, setSource] = React.useState<PaymentSource>(appSettings.paymentPlatform ?? 'cash');
    const [amount, setAmount] = React.useState<any>(1);

    React.useEffect(() => {
        if (props.amount)
            setAmount((props.amount / 100).toFixed(2));
    }, [props.amount]);


    const handlePayment = (data?: { squareToken?: any, squareVerifiedBuyer?: any }) => {
        request().post('/api/payment/pay', {
            invoiceId: props.invoiceId,
            reservationId: props.reservationId,
            amount: Decimal(amount).mul(100).toNumber(),
            source: source,
            squareToken: data?.squareToken,
            squareVerifiedBuyer: data?.squareVerifiedBuyer
        }).then((res) => {
            props.onClose();
            props.onPaymentAdded();
        }).catch((err) => {
            throw err;
        })
    }

    return (
        <Dialog open={props.open} maxWidth='sm' fullWidth>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='PayModal.title' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1} alignItems="center" sx={{ p: 1 }}>
                    <Grid size={{ xs: 12, sm: 7 }}>
                        <TextField name="payment_source" value={source} label={i18next.t('PayModal.paymentSource')}
                            onChange={e => setSource(e.target.value as PaymentSource)} select size='small' fullWidth>
                            {appSettings.paymentPlatform === 'square' &&
                                <MenuItem id="square" value='square'>{i18next.t('PaymentSource.square')}</MenuItem>
                            }
                            <MenuItem id="cash" value='cash'>{i18next.t('PaymentSource.cash')}</MenuItem>
                            {appSettings.paymentPlatform === 'stripe' &&
                                <MenuItem id="stripe" value='stripe'>{i18next.t('PaymentSource.stripe')}</MenuItem>
                            }

                            {/*<MenuItem value='credit_card'>{i18next.t('PaymentSource.creditCard')}</MenuItem>
                            <MenuItem value='debit_card'>{i18next.t('PaymentSource.debitCard')}</MenuItem>
                            <MenuItem value='interac'>{i18next.t('PaymentSource.interac')}</MenuItem>*/}
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 5 }}>
                        <TextField id="name" label={i18next.t('PayModal.amountPaid')} size='small' type='number' fullWidth value={amount} onChange={e => setAmount(e.target.value)}
                            variant="outlined" />
                    </Grid>

                    {source === 'square' &&
                        <Grid size={{ xs: 12 }} sx={{ mt: 2 }}>
                            <SquareCheckoutForm onPayment={handlePayment} />
                        </Grid>

                    }
                </Grid>
            </DialogContent>
            <DialogActions>
                {source !== 'square' && <Button variant='contained' onClick={e => handlePayment} color="primary"><Trans i18nKey='Buttons.pay' /></Button>}
                <Button variant='outlined' onClick={() => props.onClose()} color="primary"><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog>
    );
};

export default PayModal;
