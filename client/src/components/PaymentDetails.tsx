import { Button, Divider, List, ListItem, ListItemText, Stack, Typography } from "@mui/material";
import i18next from "i18next";
import moment from "moment";
import { Invoice, Payment } from "../types/Reservation";

export interface PaymentDetailsProps {
    invoice?: Invoice;
    onRefund?: (payment: Payment) => void;
}

const PaymentDetails = (props: PaymentDetailsProps) => {
    const isRefunded = (p: Payment) =>
        !!p.refund_date ||
        (p.payment_refund_amount ?? 0) >= p.payment_amount;
    return (
        <List dense sx={{ width: '100%' }}>
            {props.invoice?.payments?.map((payment, index) => (
                <div key={payment.id ?? index}>
                    <ListItem alignItems="flex-start" secondaryAction={
                        <Button variant="outlined" color="error" size="small" disabled={isRefunded(payment)} onClick={() => props.onRefund && props.onRefund(payment)}>
                            {i18next.t('Buttons.refund')}
                        </Button>
                    }>
                        <ListItemText
                            primary={
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <Typography fontWeight={600} variant="caption">
                                        {(payment.payment_amount / 100).toFixed(2)} $
                                    </Typography>

                                    {payment.payment_refund_amount && (
                                        <Typography color="error" variant="caption">
                                            {`(${i18next.t('PaymentDetails.refund')}: ${(payment.payment_refund_amount / 100).toFixed(2)} $)`}
                                        </Typography>
                                    )}
                                </Stack>
                            }
                            secondary={
                                <Typography variant="caption">{
                                    `${moment(payment.creation_date).format('YYYY-MM-DD')} (${payment.payment_source})`}
                                </Typography>
                            }
                        />
                    </ListItem>

                    {index < (props.invoice?.payments?.length ?? 0) - 1 && <Divider />}
                </div>
            ))}
        </List>
    );
};

export default PaymentDetails;