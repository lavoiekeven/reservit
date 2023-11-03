import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Typography, MenuItem } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { ResourceType } from '../../../types/Resource';
import { PricingModel } from '../../../types/PricingModel';
import moment from 'moment';
import MultipleDateRangePicker from './MultipleDateRangePicker';
import VariablePricePicker from './VariablePricePicker';
import ListPicker from '../Resources/ListPicker';
import { DatePicker, TimePicker } from '@mui/x-date-pickers';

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
        allow_online_reservation: true
    }


    const [inputValue, setInputValue] = React.useState('');


    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<PricingModel>(emptyFormData);
    const isEdition = (props.editSellingModel) ? true : false;

    const loadResource = (resourceType: PricingModel) => {
        if (resourceType) {
            const formData: PricingModel = { ...emptyFormData, ...resourceType };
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
        const pricingModel: PricingModel = {
            ...formData
        };

        if (formData.id)
            pricingModel.id = formData.id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/pricingmodel', pricingModel).then((res) => {
            let createdSellingModel = pricingModel;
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
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        newFormData[field] = event.target.value;
        setFormData(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };

        if (field === 'startDate' && value && value > newFormData.endDate)
            newFormData.endDate = moment(value).add(1, 'days');

        newFormData[field] = value;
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

                    <Grid item xs={12}>
                        <Typography sx={{}} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.general' /></Typography>
                    </Grid>
                    <Grid item xs={6}>
                        <Grid container spacing={1}>
                            <Grid item xs={12}>
                                <TextField id="name" fullWidth label={i18next.t('SellingModelEditor.name')} size='small'
                                    value={formData.name} onChange={handleChange} variant="filled" required error={isError('name')} />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField name="type" fullWidth label={i18next.t('SellingModelEditor.sellingScheduleType')} size='small'
                                    value={formData.type} onChange={handleChange} select variant='filled'>
                                    <MenuItem key='daily' value='daily'>{i18next.t('SellingSchedule.daily')}</MenuItem>
                                </TextField>
                            </Grid>
                            <Grid item xs={12}>
                                <TextField id="description" fullWidth label={i18next.t('SellingModelEditor.description')} size='small' multiline
                                    rows={2} value={formData.description} onChange={handleChange} variant="filled" />
                            </Grid>
                        </Grid>
                    </Grid>

                    <Grid item container spacing={1} xs={6}>
                        <Grid item xs={12}>
                            <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.sellingSchedule' /></Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <DatePicker openTo="year" views={['year', 'month', 'day']} label={i18next.t('SellingSchedule.startDate')} value={formData.start_date}
                                onChange={(newValue: any) => handleTypedDataChange('start_date', newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params: any) => <TextField {...params} helperText={null} size='small' variant="filled" />}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <DatePicker openTo="year" views={['year', 'month', 'day']} label={i18next.t('SellingSchedule.endDate')} value={formData.end_date}
                                onChange={(newValue: any) => handleTypedDataChange('end_date', newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params: any) => <TextField {...params} helperText={null} size='small' variant="filled" />}
                            />
                        </Grid>
                        <Grid item xs={6} />
                        <Grid item xs={12}>
                            <MultipleDateRangePicker dates={formData.unavailable_dates} onChange={(newDates) => handleTypedDataChange('unavailable_dates', newDates)} />
                        </Grid>

                    </Grid>

                    <Grid item container spacing={1} xs={6}>
                        <Grid item xs={12}>
                            <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.prices' /></Typography>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="default_unit_price" fullWidth label={i18next.t('SellingModelEditor.basePrice')} size='small'
                                value={formData.default_unit_price} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <VariablePricePicker prices={formData.custom_unit_prices} onChange={(newPrices) => handleTypedDataChange('custom_unit_prices', newPrices)} />
                        </Grid>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default SellingModelEditorModal