import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, TextField } from '@mui/material';
import i18next from 'i18next';
import React from 'react';
import { Trans } from 'react-i18next';
import { Payment } from '../../../../types/Reservation';
import request from '../../../../helpers/myAxios';
import { numberToPriceString } from '../../../../helpers/Tools';
import { Decimal } from 'decimal.js';

type Props = {
    open: boolean,
    payment: Payment | null,
    onClose: () => void,
    onRefundDone: () => void
};

const RefundModal = (props: Props) => {
    const [amount, setAmount] = React.useState<any>(1);

    function handleRefund(): void {
        if (props.payment && amount > 0) {
            request().post('/api/payment/refund', {
                paymentId: props.payment.id,
                amount: Decimal(amount).mul(100).toNumber(),
            }).then((res) => {
                props.onClose();
                props.onRefundDone();
            }).catch((err) => {
                throw err;
            });
        }
    }

    const toRefund = numberToPriceString(props.payment ? (props.payment.payment_amount ?? 0) - (props.payment.payment_refund_amount ?? 0) : 0);

    return (
        <Dialog open={props.open} maxWidth='sm' fullWidth>
            <DialogTitle id="form-dialog-title">{i18next.t('RefundModal.title') + ' (max: ' + toRefund + ')'}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1} alignItems="center" sx={{ p: 1 }}>
                    <Grid size={{ xs: 12, sm: 5 }}>
                        <TextField id="name" label={i18next.t('RefundModal.amountRefunded')} size='small' type='number' fullWidth value={amount} onChange={e => setAmount(e.target.value)}
                            variant="outlined" />
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' onClick={e => handleRefund()} color="primary"><Trans i18nKey='Buttons.refund' /></Button>
                <Button variant='outlined' onClick={() => props.onClose()} color="primary"><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog>
    );
};

export default RefundModal;
