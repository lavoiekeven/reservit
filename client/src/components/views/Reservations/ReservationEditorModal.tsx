import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, MenuItem, IconButton } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { Reservation, Address, Bill } from '../../../types/Reservation';
import { Resource, ResourceType } from '../../../types/Resource';
import { PricingModel } from '../../../types/PricingModel';
import moment from 'moment';
import { Country, State, City } from 'country-state-city';

import ClearIcon from '@mui/icons-material/Clear';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import ResourceFinderModal from './ResourceFinderModal';
import { Schedule } from '@mui/icons-material';
import { makeBill } from '../../../helpers/BillingCalculator';
import { useConfirm } from '../../modals/ConfirmModal';
import { DatePicker } from '@mui/x-date-pickers';

export interface ReservationEditorModalProps {
    open?: boolean,
    onSave?: (reservation: Reservation) => void,
    onAbort?: () => void,
    editReservation?: Reservation | null,
    resourceTypes: ResourceType[]
    sellingModels: PricingModel[]
}

const ReservationEditorModal = (props: ReservationEditorModalProps) => {
    const notify = useNotify();
    const confirm = useConfirm();
    const emptyFormData: Reservation = {
        id: '',
        start_date: moment().startOf('day').toDate(),
        end_date: moment().startOf('day').add(1, 'd').toDate(),
        resource_id: '',
        resource_type_id: '',
        billing_address: {
            id: '',
            first_name: '',
            last_name: '',
            address1: '',
            address2: '',
            email: '',
            country: '',
            city: '',
            state: '',
            zipcode: '',
            phone: ''
        },
        payment_status: 'unpaid',
        card_ids: [],
        note: '',
        bill: {
            lines: [],
            applied_taxes: [],
            total_price_before_taxes: 0,
            total_price: 0
        },
        status: 'planning'
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<Reservation>(emptyFormData);
    const [selectedResourceType, setSelectedResourceType] = useState<ResourceType | null>(null);
    const isEdition = (props.editReservation) ? true : false;
    const [openResourceFinder, setOpenResourceFinder] = useState(false);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
    const [selectedSellingModel, setSelectedSellingModel] = useState<PricingModel | null>(null);

    const loadReservation = (reservation: Reservation) => {
        setFormData(reservation);

        let resourceType = props.resourceTypes.find(item => item.id === reservation.resource_type_id);
        setSelectedResourceType(resourceType ? resourceType : null);

        request().get('/resource/' + reservation.resource_id, {}).then((res) => {
            setSelectedResource(res.data);
        }).catch((err) => {
        });
    }

    useEffect(() => {
        if (!selectedResourceType && props.resourceTypes.length)
            setSelectedResourceType(props.resourceTypes[0])
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.resourceTypes])

    useEffect(() => {
        if (props.editReservation)
            loadReservation(props.editReservation);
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

        let newErrors: string[] = [];
        if (!(formData.billing_address as Address).first_name)
            newErrors.push('first_name');
        if (!formData.resource_id)
            newErrors.push('resource_id');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/reservation', { reservation: formData }).then((res) => {
            let reservation = formData;
            if (!reservation.id) {
                reservation.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(reservation);

            notify.success(i18next.t(isEdition ? 'ReservationEditorModal.msgModified' : 'ReservationEditorModal.msgCreated'));
            handleClear();

        }).catch((err) => {
            notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleDelete = () => {
        confirm({
            description: i18next.t('ReservationEditorModal.msgConfirmDelete'),
            confirmationText: i18next.t('buttons.yes'),
            cancellationText: i18next.t('buttons.no')
        }).then(() => {
            request().delete('/reservation/' + formData.id).then((res) => {

                if (props.onAbort)
                    props.onAbort();

                notify.success(i18next.t('ReservationEditorModal.msgDeleted'));
                handleClear();

            }).catch((err) => {
                notify.error(err.message);
            });
        })
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        let keys = event.target.name.split('.');
        if (keys.length === 0)
            keys = event.target.id.split('.');

        if (keys.length === 1)
            newFormData[keys[0]] = event.target.value;
        else if (keys.length === 2)
            newFormData[keys[0]][keys[1]] = event.target.value;
        setFormData(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };

        newFormData[field] = value;
        setFormData(newFormData);
    }

    const handleTypeChange = (event: any) => {
        let resourceType = props.resourceTypes.find(item => item.id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);
    }

    const handleFindResource = () => {
        setOpenResourceFinder(true);
    }

    const handleClearResource = () => {
        const newFormData: Reservation = {
            ...formData,
            resource_id: ''
        };
        setFormData(newFormData);
        setSelectedResource(null);
        setSelectedSellingModel(null)
    }

    const handleSelectResource = (resource: Resource, startDate: Date, duration: number, pricingModel: PricingModel) => {
        const bill = makeBill(resource.name, startDate, duration, pricingModel);
        const newFormData: Reservation = {
            ...formData,
            resource_id: resource.id as string,
            resource_type_id: resource.resource_type_id,
            start_date: startDate,
            end_date: moment(startDate).add(duration, 'd').toDate(),
            bill: bill
        };
        setFormData(newFormData);
        setSelectedResource(resource);
        setOpenResourceFinder(false);
        setSelectedSellingModel(pricingModel);
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    const bill: any[] = [];
    if (formData.bill && (formData.bill as Bill).lines.length) {
        bill.push(<Grid item xs={6} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.listItem' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.count' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.itemPrice' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.sumPrice' /></Typography>
        </Grid>);

        (formData.bill as Bill).lines.forEach(item => {
            bill.push(<Grid item xs={6}>
                <Typography variant='caption'>{item.label}</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.count}x</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.price}$</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.sumPrice}$</Typography>
            </Grid>);
        });

        (formData.bill as Bill).applied_taxes.forEach(item => {
            bill.push(<Grid item xs={6} />);
            bill.push(<Grid item xs={2} />);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>({item.name})</Typography>
            </Grid>);
            bill.push(<Grid item xs={2}>
                <Typography variant='caption'>{item.price}$</Typography>
            </Grid>);
        });

        bill.push(<Grid item xs={6} sx={{ borderLeft: 1, borderTop: 1, borderBottom: 1 }}>
            <Typography variant='subtitle2'><Trans i18nKey='ReservationEditorModal.total' /></Typography>
        </Grid>);
        bill.push(<Grid item xs={2} sx={{ borderTop: 1, borderBottom: 1 }} />);
        bill.push(<Grid item xs={2} sx={{ borderTop: 1, borderBottom: 1 }} />);
        bill.push(<Grid item xs={2} sx={{ border: 1 }}>
            <Typography variant='caption'>{(formData.bill as Bill).total_price}$</Typography>
        </Grid>);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ReservationEditorModal.titleEdit' /> : <Trans i18nKey='ReservationEditorModal.titleCreate' />}</DialogTitle>
            <DialogContent>
                <Grid container spacing={1} sx={{ mt: 1 }}>
                    <Grid item xs={12}>
                        <TextField name="resource_type_id" value={selectedResourceType?.id} label={i18next.t('ReservationEditorModal.resourceType')}
                            onChange={handleTypeChange} select fullWidth size='small'>
                            {props.resourceTypes.map(item => { return <MenuItem value={item.id}>{item.name}</MenuItem> })}
                        </TextField>
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.when' /></Typography>
                    </Grid>
                    <Grid item xs={6}>
                        <DatePicker disabled={formData.resource_id !== ''} openTo="month" views={['month', 'day']} label={i18next.t('ReservationEditorModal.startDate')} value={formData.start_date}
                            onChange={(newValue: any) => handleTypedDataChange('scheduledDate', newValue)} inputFormat='yyyy-MM-dd'
                            renderInput={(params: any) => <TextField  {...params} fullWidth helperText={null} size='small' variant="filled" />}
                        />
                    </Grid>
                    <Grid item xs={6}>
                        <TextField disabled={formData.resource_id !== ''} name="duration" fullWidth label={i18next.t('ReservationEditorModal.duration')} size='small'
                            value={formData.end_date} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.what' /></Typography>
                    </Grid>
                    <Grid item xs={10} sx={{ border: 1, borderRadius: 1 }}>
                        <Typography variant='h6'>{formData.resource_id ? selectedResource?.name : ''}</Typography>
                    </Grid>
                    <Grid item xs={2} sx={{ p: 1 }}>
                        <IconButton sx={{ borderRadius: 1, border: 1, p: '4px' }} onClick={handleClearResource} disabled={formData.resource_id === ''}>
                            <ClearIcon />
                        </IconButton>
                        <IconButton sx={{ ml: 1, borderRadius: 1, border: 1, p: '4px' }} onClick={handleFindResource} disabled={formData.resource_id !== ''}>
                            <TravelExploreIcon />
                        </IconButton>
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.who' /></Typography>
                    </Grid>

                    <Grid item xs={6}>
                        <TextField name="billing_address.first_name" fullWidth label={i18next.t('Address.first_name')} size='small'
                            value={(formData.billing_address as Address).first_name} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={6}>
                        <TextField name="billing_address.last_name" fullWidth label={i18next.t('Address.last_name')} size='small'
                            value={(formData.billing_address as Address).last_name} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField name="billing_address.address1" fullWidth label={i18next.t('Address.address1')} size='small'
                            value={(formData.billing_address as Address).address1} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={12}>
                        <TextField name="billing_address.address2" fullWidth label={i18next.t('Address.address2')} size='small'
                            value={(formData.billing_address as Address).address2} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="billing_address.country" fullWidth label={i18next.t('Address.country')} size='small'
                            value={(formData.billing_address as Address).country} select onChange={handleChange} variant="filled" >
                            {Country.getAllCountries().map(item => { return <MenuItem value={item.isoCode}>{item.name}</MenuItem> })}
                        </TextField>
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="billing_address.state" fullWidth label={i18next.t('Address.state')} size='small'
                            value={(formData.billing_address as Address).state} select onChange={handleChange} variant="filled" disabled={!(formData.billing_address as Address).state}>
                            {State.getStatesOfCountry((formData.billing_address as Address).state).map(item => { return <MenuItem value={item.isoCode}>{item.name}</MenuItem> })}
                        </TextField>
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="billing_address.city" fullWidth label={i18next.t('Address.city')} size='small'
                            value={(formData.billing_address as Address).city} select onChange={handleChange} variant="filled" disabled={!(formData.billing_address as Address).city}>
                            {City.getCitiesOfState((formData.billing_address as Address).city, (formData.billing_address as Address).state).map(item => { return <MenuItem value={item.name}>{item.name}</MenuItem> })}
                        </TextField>
                    </Grid>
                    <Grid item xs={4}>
                        <TextField name="billing_address.zipcode" fullWidth label={i18next.t('Address.zipcode')} size='small'
                            value={(formData.billing_address as Address).zipcode} onChange={handleChange} variant="filled" />
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ReservationEditorModal.price' /></Typography>
                    </Grid>
                    {bill}

                </Grid>
                <ResourceFinderModal open={openResourceFinder} resourceType={selectedResourceType}
                    onAbort={() => { setOpenResourceFinder(false); }} onSelect={handleSelectResource} startDate={formData.start_date}
                    endDate={formData.end_date} />
            </DialogContent>
            <DialogActions>
                {isEdition ? <Button variant='outlined' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button> : null}
                <div style={{ flexGrow: 1 }} />
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.reserve' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )

}

export default ReservationEditorModal