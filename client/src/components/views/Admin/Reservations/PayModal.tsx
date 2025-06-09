import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, MenuItem, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import { PaymentSource, PaymentStatus } from '../../../../types/Reservation';

type Props = {
    open: boolean,
    amount: number,
    onClose: () => void,
    onPay: (source: PaymentSource, amount: number, status: PaymentStatus, transactionId?: string) => void
};

const PayModal = (props: Props) => {

    const [source, setSource] = React.useState<PaymentSource>('cash');
    const [status, setStatus] = React.useState<PaymentStatus>('paid');
    const [amount, setAmount] = React.useState<any>(1);

    React.useEffect(() => {
        if (props.amount)
            setAmount((props.amount / 100).toFixed(2));
    }, [props.amount]);


    const handlePay = () => {
        props.onPay(source, amount, status);
    }

    return (
        <Dialog open={props.open} maxWidth='sm' fullWidth>
            <DialogTitle id="form-dialog-title">{<Trans i18nKey='PayModal.title' />}</DialogTitle>
            <DialogContent>
                <Box sx={{ p: 2 }}>
                    <TextField name="payment_source" value={source} label={i18next.t('PayModal.paymentSource')}
                        onChange={e => setSource(e.target.value as PaymentSource)} select size='small' sx={{ width: 250 }}>
                        <MenuItem value='cash'>{i18next.t('PaymentSource.cash')}</MenuItem>
                        <MenuItem value='credit_card'>{i18next.t('PaymentSource.creditCard')}</MenuItem>
                        <MenuItem value='debit_card'>{i18next.t('PaymentSource.debitCard')}</MenuItem>
                        <MenuItem value='interac'>{i18next.t('PaymentSource.interac')}</MenuItem>
                    </TextField>
                    <TextField id="name" label={i18next.t('PayModal.amountPaid')} size='small' type='number' value={amount} onChange={e => setAmount(e.target.value)}
                        variant="outlined" sx={{ px: 1 }} />
                    <TextField name="payment_status" value={source} label={i18next.t('PayModal.status')}
                        onChange={e => setStatus(e.target.value as PaymentStatus)} select size='small' sx={{ width: 250 }}>
                        <MenuItem value='paid'>{i18next.t('PaymentStatus.paid')}</MenuItem>
                        <MenuItem value='reimbursed'>{i18next.t('PaymentStatus.reimbursed')}</MenuItem>
                    </TextField>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' onClick={handlePay} color="primary"><Trans i18nKey='Buttons.pay' /></Button>
                <Button variant='outlined' onClick={() => props.onClose()} color="primary"><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog>
    );
};

export default PayModal;
