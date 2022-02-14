import React, { SyntheticEvent, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, Chip, FormControl, InputLabel, MenuItem, OutlinedInput, Select, IconButton, InputAdornment, Autocomplete, AutocompleteChangeDetails, AutocompleteChangeReason, Paper, List, ListSubheader, ListItem, ListItemText } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { makeStyles } from '../../hooks/makeStyles';
import { IUNIT_TYPE, IDATA_TYPE, IDataModel, IResourceType, IDataTypes, IUnits } from '../../../data/IResource';
import { v4 as uuidv4 } from 'uuid';
import { ISellingModel } from '../../../data/ISellingModel';
import moment from 'moment';
import { DatePicker, LocalizationProvider, TimePicker } from '@mui/lab';
import AdapterDateFns from '@mui/lab/AdapterDateFns';
import MultipleDateRangePicker from './MultipleDateRangePicker';
import VariablePricePicker from './VariablePricePicker';

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
    PaperProps: {
        style: {
            maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
            width: 250,
        },
    },
};

const useStyles = makeStyles()(() => ({
    root: {
        width: '100%',
        paddingTop: '10px'
    },
    search: {
        flex: 'auto',
        display: 'flex',
        padding: '8px',
        alignItems: 'center',
        justifyContent: 'flex-end'
    },
    filterButton: {
        marginLeft: '4px',
        marginRight: '4px'
    },
    datePicker: {
        padding: '0px',
        margin: '0px'
    },
    generalFields: {
        paddingTop: '8px'
    },
    customFields: {
        overflow: 'auto',
        height: '300px',
        width: '100%'
    },
    groupHeader: {
        padding: '0px'
    },
    locationGroup: {
        paddingTop: '67px'
    }
}));

export interface Props {
    open?: boolean,
    onSave?: (object: ISellingModel) => void,
    onAbort?: () => void,
    editSellingModel?: ISellingModel | null
}

const SellingModelEditorModal = (props: Props) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const emptyFormData: ISellingModel = {
        _id: '',
        name: '',
        description: '',
        sellingSchedule: {
            type: "daily",
            startDate: moment().toDate(),
            endDate: moment().add(1, 'day').toDate(),
            startTime: moment().toDate(),
            unavailableDates: [],
            basePrice: 0,
            dailyPrices: []
        },
        allowOnlineReservation: true
    }


    const [inputValue, setInputValue] = React.useState('');


    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<ISellingModel>(emptyFormData);
    const isEdition = (props.editSellingModel) ? true : false;

    const loadResource = (resourceType: ISellingModel) => {
        if (resourceType) {
            const formData: ISellingModel = { ...emptyFormData, ...resourceType };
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
        const sellingModel: ISellingModel = {
            ...formData
        };

        if (formData._id)
            sellingModel._id = formData._id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/sellingmodel', { sellingModel: sellingModel }).then((res) => {
            let createdSellingModel = sellingModel;
            if (!createdSellingModel._id) {
                createdSellingModel._id = res.data._id;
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

    const handleSellingScheduleChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };
        newFormData.sellingSchedule[field] = value;
        setFormData(newFormData);
    }





    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='lg'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='SellingModelEditor.titleEdit' /> : <Trans i18nKey='SellingModelEditor.titleCreate' />}</DialogTitle>
            <DialogContent className={classes.root}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">

                        <Grid item xs={12}>
                            <Typography sx={{}} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.general' /></Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <TextField id="name" fullWidth label={i18next.t('SellingModelEditor.name')} size='small'
                                value={formData.name} onChange={handleChange} variant="filled" required error={isError('name')} />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField name="type" fullWidth label={i18next.t('SellingModelEditor.sellingScheduleType')} size='small'
                                value={formData.sellingSchedule.type} onChange={(e) => handleSellingScheduleChange('type', e.target.value)} select variant='filled'>
                                <MenuItem key='daily' value='daily'>{i18next.t('SellingSchedule.daily')}</MenuItem>
                            </TextField>
                        </Grid>
                        <Grid item xs={6}>
                            <TextField id="description" fullWidth label={i18next.t('SellingModelEditor.description')} size='small' multiline
                                rows={2} value={formData.description} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={6} />

                        <Grid item container spacing={1} xs={6}>
                            <Grid item xs={12}>
                                <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.sellingSchedule' /></Typography>
                            </Grid>
                            {
                                formData.sellingSchedule.type === "daily" ?
                                    [<Grid item xs={6}>
                                        <DatePicker label={i18next.t('SellingSchedule.startDate')} value={formData.sellingSchedule.startDate}
                                            onChange={(newValue) => handleSellingScheduleChange('startDate', newValue)} inputFormat='yyyy-MM-dd'
                                            renderInput={(params) => <TextField {...params} helperText={null} size='small' variant="filled" />}
                                        />
                                    </Grid>,
                                    <Grid item xs={6}>
                                        <DatePicker label={i18next.t('SellingSchedule.endDate')} value={formData.sellingSchedule.endDate}
                                            onChange={(newValue) => handleSellingScheduleChange('endDate', newValue)} inputFormat='yyyy-MM-dd'
                                            renderInput={(params) => <TextField {...params} helperText={null} size='small' variant="filled" />}
                                        />
                                    </Grid>,
                                    <Grid item xs={6}>
                                        <TimePicker
                                            label={i18next.t('SellingSchedule.startTime')}
                                            value={formData.sellingSchedule.startTime}
                                            onChange={(newValue) => handleSellingScheduleChange("startTime", newValue)}
                                            renderInput={(params) => <TextField {...params} size='small' variant="filled" />}
                                        />
                                    </Grid>,
                                    <Grid item xs={6} />,
                                    <Grid item xs={12}>
                                        <MultipleDateRangePicker dates={formData.sellingSchedule.unavailableDates} onChange={(newDates) => handleSellingScheduleChange('unavailableDates', newDates)} />
                                    </Grid>
                                    ]
                                    : null
                            }

                        </Grid>

                        <Grid item container spacing={1} xs={6}>
                            <Grid item xs={12}>
                                <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='SellingModelEditor.prices' /></Typography>
                            </Grid>
                            {
                                formData.sellingSchedule.type === "daily" ?
                                    [<Grid item xs={12}>
                                        <TextField id="basePrice" fullWidth label={i18next.t('SellingModelEditor.basePrice')} size='small'
                                            value={formData.sellingSchedule.basePrice} onChange={(e) => handleSellingScheduleChange("basePrice", e.target.value)} variant="filled" />
                                    </Grid>,
                                    <Grid item xs={12}>
                                        <VariablePricePicker prices={formData.sellingSchedule.dailyPrices} onChange={(newPrices) => handleSellingScheduleChange('dailyPrices', newPrices)} />
                                    </Grid>]
                                    : null
                            }
                        </Grid>
                    </Grid>
                </LocalizationProvider>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default SellingModelEditorModal