import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, MenuItem, Radio, Stack, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import { DatePicker } from '@mui/x-date-pickers';
import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { Policy, PricingModel } from '../../../../types/PricingModel';
import { useNotify } from '../../../hooks/NotifyProvider';
import CustomFeesPicker from './CustomFeesPicker';
import MultipleDateRangePicker from './MultipleDateRangePicker';
import Decimal from 'decimal.js';

export interface Props {
    open?: boolean,
    onSave?: (object: PricingModel) => void,
    onAbort?: () => void,
    editSellingModel?: PricingModel | null
}

const SellingModelEditorModal = (props: Props) => {
    const notify = useNotify();
    const emptyFormData: PricingModel = {
        id: '',
        name: '',
        description: '',
        type: "daily",
        start_date: moment().toDate(),
        end_date: moment().add(1, 'day').toDate(),
        unavailable_dates: [],
        default_unit_price: 0,
        custom_unit_prices: [],
        custom_fees: [],
        allow_online_reservation: true,
        included_adult_count: 2,
        included_child_count: 2,
        additional_adult_price: 0,
        additional_child_price: 0
    }

    const [policies, setPolicies] = useState<Policy[]>([]);
    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<PricingModel>(emptyFormData);
    const isEdition = (props.editSellingModel) ? true : false;

    useEffect(() => {
        request().get('/api/policy').then((res) => {
            setPolicies(res.data);

        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setPolicies([]);
            else
                notify.info(i18next.t('PublicReservation.msgNoCampingFieldFound'));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const loadResource = (resourceType: PricingModel) => {
        if (resourceType) {
            const formData: PricingModel = { ...emptyFormData, ...resourceType };
            formData.default_unit_price = new Decimal(formData.default_unit_price).dividedBy(100).toNumber();
            formData.additional_adult_price = formData.additional_adult_price ? new Decimal(formData.additional_adult_price).dividedBy(100).toNumber() : 0;
            formData.additional_child_price = formData.additional_child_price ? new Decimal(formData.additional_child_price).dividedBy(100).toNumber() : 0;
            if (formData.weekend_price)
                formData.weekend_price = new Decimal(formData.weekend_price).dividedBy(100).toNumber();
            if (!formData.custom_fees)
                formData.custom_fees = [];
            setFormData(formData);
        }
    }

    useEffect(() => {
        if (props.editSellingModel)
            loadResource(props.editSellingModel);
        else
            handleClear();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleClear = () => {
        setErrors([]);
        setFormData(emptyFormData);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {

        if (formData.require_full_weekend_booking && !formData.weekend_price) {
            notify.error(i18next.t('SellingModelEditor.msgWeekendPriceRequired'));
            return;
        }

        const pricingModel: PricingModel = {
            ...formData
        };

        pricingModel.default_unit_price = new Decimal(pricingModel.default_unit_price).times(100).toNumber();
        pricingModel.additional_adult_price = pricingModel.additional_adult_price ? new Decimal(pricingModel.additional_adult_price).times(100).toNumber() : 0;
        pricingModel.additional_child_price = pricingModel.additional_child_price ? new Decimal(pricingModel.additional_child_price).times(100).toNumber() : 0;
        if (pricingModel.weekend_price)
            pricingModel.weekend_price = new Decimal(pricingModel.weekend_price).times(100).toNumber();

        if (formData.id)
            pricingModel.id = formData.id;

        const newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request().post('/api/pricingmodel', pricingModel).then((res) => {
            const createdSellingModel = pricingModel;
            if (!createdSellingModel.id) {
                createdSellingModel.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(createdSellingModel);

            notify.success(i18next.t(isEdition ? 'SellingModelEditor.msgResource' : 'SellingModelEditor.msgResource'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };

        let value = event.target.value
        if (event.target.value === 'none')
            value = '';

        let field = event.target.id;
        if (!field)
            field = event.target.name;
        newFormData[field] = value;
        setFormData(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };

        if (field === 'start_date' && value && value > newFormData.end_date)
            newFormData.end_date = moment(value).add(1, 'days');

        newFormData[field] = value;
        setFormData(newFormData);
    }

    const handleCheckChange = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {

        const newFormData: any = { ...formData };

        switch (key) {
            case 'no_require_weekend':
                newFormData.require_weekend_pair_booking = false;
                newFormData.require_full_weekend_booking = false;
                break;
            case 'require_weekend_pair_booking':
                newFormData[key] = e.target.checked;
                if (e.target.checked)
                    newFormData.require_full_weekend_booking = false;
                break;
            case 'require_full_weekend_booking':
                newFormData[key] = e.target.checked;
                if (e.target.checked)
                    newFormData.require_weekend_pair_booking = false;
                break;
            case 'allow_online_reservation':
                newFormData[key] = e.target.checked;
                break;
        }

        setFormData(newFormData);
    }

    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='lg'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='SellingModelEditor.titleEdit' /> : <Trans i18nKey='SellingModelEditor.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">


                    <Grid item xs={6}>
                        <Grid container spacing={1}>

                            <Grid item xs={12}>
                                <Typography sx={{}} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.general' /></Typography>
                            </Grid>
                            <Grid item xs={12}>
                                <TextField id="name" fullWidth label={i18next.t('SellingModelEditor.name')} size='small'
                                    value={formData.name} onChange={handleChange} variant="outlined" required error={isError('name')} />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField name="type" fullWidth label={i18next.t('SellingModelEditor.sellingScheduleType')} size='small'
                                    value={formData.type} onChange={handleChange} select variant='outlined'>
                                    <MenuItem key='daily' value='daily'>{i18next.t('SellingSchedule.daily')}</MenuItem>
                                </TextField>
                            </Grid>
                            <Grid item xs={12}>
                                <TextField id="description" fullWidth label={i18next.t('SellingModelEditor.description')} size='small' multiline
                                    rows={2} value={formData.description} onChange={handleChange} variant="outlined" />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField id="policy_id" select label={i18next.t('SellingModelEditor.policy')} value={formData.policy_id ?? 'none'}
                                    slotProps={{ select: { native: true, }, }} size='small' fullWidth onChange={handleChange}>
                                    <option key='none' value='none'>{i18next.t('SellingModelEditor.noPolicy')}</option>
                                    {policies.map((policy) => (<option key={policy.id} value={policy.id}>{policy.name}</option>))}
                                </TextField>
                            </Grid>

                            <Grid item xs={12}>
                                <FormControlLabel control={<Checkbox checked={formData.allow_online_reservation}
                                    onChange={(e) => handleCheckChange('allow_online_reservation', e)} size='small' />}
                                    label={i18next.t('SellingModelEditor.allowOnlineReservation')} />
                            </Grid>
                            <Grid item xs={6}>
                                <DatePicker label={i18next.t('SellingSchedule.startDate')}
                                    value={moment(formData.start_date)}
                                    onChange={(newValue: any) => handleTypedDataChange('start_date', newValue)} format='YYYY-MM-DD'
                                />
                            </Grid>
                            <Grid item xs={6}>
                                <DatePicker label={i18next.t('SellingSchedule.endDate')} value={moment(formData.end_date)}
                                    onChange={(newValue: any) => handleTypedDataChange('end_date', newValue)} format='YYYY-MM-DD'
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <MultipleDateRangePicker dates={formData.unavailable_dates} onChange={(newDates) => handleTypedDataChange('unavailable_dates', newDates)} />
                            </Grid>
                        </Grid>

                    </Grid>

                    <Grid item container spacing={1} xs={6}>
                        <Grid item xs={12}>
                            <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.prices' /></Typography>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="default_unit_price" fullWidth label={i18next.t('SellingModelEditor.basePrice')} size='small'
                                value={formData.default_unit_price} onChange={handleChange} variant="outlined" />
                        </Grid>


                        <Grid item xs={12}>
                            <Box sx={{ borderRadius: 1, border: '1px solid #ccc', p: 1 }}>
                                <Typography variant='subtitle2' sx={{ pb: 1 }}><Trans i18nKey='SellingModelEditor.includedAdult' /></Typography>
                                <Stack direction="row" sx={{}} spacing={1}>
                                    <TextField id="included_adult_count" type='number' fullWidth label={i18next.t('SellingModelEditor.includedAdultCount')} size='small'
                                        value={formData.included_adult_count} onChange={handleChange} variant="outlined" />

                                    <TextField id="additional_adult_price" fullWidth label={i18next.t('SellingModelEditor.additionalAdultPrice')} size='small'
                                        value={formData.additional_adult_price} onChange={handleChange} variant="outlined" />
                                </Stack>
                                <Typography variant='subtitle2' sx={{ pb: 1 }}><Trans i18nKey='SellingModelEditor.includedChild' /></Typography>
                                <Stack direction="row" spacing={1}>
                                    <TextField id="included_child_count" type='number' fullWidth label={i18next.t('SellingModelEditor.includedChildCount')} size='small'
                                        value={formData.included_child_count} onChange={handleChange} variant="outlined" />
                                    <TextField id="additional_child_price" fullWidth label={i18next.t('SellingModelEditor.additionalChildPrice')} size='small'
                                        value={formData.additional_child_price} onChange={handleChange} variant="outlined" />
                                </Stack>
                            </Box>
                        </Grid>


                        <Grid item xs={12}>
                            <Box sx={{ borderRadius: 1, border: '1px solid #ccc', p: 1 }}>
                                <Typography variant='subtitle2' sx={{ pb: 1 }}><Trans i18nKey='SellingModelEditor.weekendBookingPolicy' /></Typography>
                                <FormControlLabel control={<Radio checked={(!formData.require_weekend_pair_booking && !formData.require_full_weekend_booking)}
                                    onChange={(e) => handleCheckChange('no_require_weekend', e)} size='small' />}
                                    label={i18next.t('SellingModelEditor.weekendAsNormalDay')} />
                                <FormControlLabel control={<Radio checked={formData.require_weekend_pair_booking}
                                    onChange={(e) => handleCheckChange('require_weekend_pair_booking', e)} size='small' />}
                                    label={i18next.t('SellingModelEditor.requireWeekendPairBooking')} />
                                <FormControlLabel control={<Radio checked={formData.require_full_weekend_booking}
                                    onChange={(e) => handleCheckChange('require_full_weekend_booking', e)} size='small' />}
                                    label={i18next.t('SellingModelEditor.requireFullWeekendBooking')} />
                                <Box sx={{ pl: 2 }}>
                                    <TextField disabled={!formData.require_full_weekend_booking} id="weekend_price" fullWidth label={i18next.t('SellingModelEditor.weekendPrice')} size='small'
                                        value={formData.weekend_price} onChange={handleChange} variant="outlined" />
                                </Box>
                            </Box>
                        </Grid>
                        {/*<Grid item xs={12}>
                            <VariablePricePicker custom_unit_prices={formData.custom_unit_prices} onChange={(newPrices) => handleTypedDataChange('custom_unit_prices', newPrices)} />
                        </Grid>*/}
                        <Grid item xs={12}>
                            <CustomFeesPicker customFees={formData.custom_fees} onChange={(newCustomFees) => handleTypedDataChange('custom_fees', newCustomFees)} />
                        </Grid>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='Buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default SellingModelEditorModal