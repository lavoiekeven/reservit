import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, Chip, FormControl, InputLabel, MenuItem, OutlinedInput, Select, IconButton, InputAdornment } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { makeStyles } from '../../hooks/makeStyles';
import { IBooleanData, IComboBoxData, IComboBoxMultipleData, IData, IDataModel, ILengthData, INumberData, IResource, IStringData, ISurfaceData, IVolumeData } from '../../../data/IResource';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { IResourceType } from '../../../data/IResource';
import { DataEditor } from './DataEditor';
import ListPicker from './ListPicker';
import { ISellingModel } from '../../../data/ISellingModel';
import moment from 'moment';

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

export interface ResourcesEditorModalProps {
    open?: boolean,
    onSave?: (object: IResource) => void,
    onAbort?: () => void,
    editResource?: IResource | null,
    resourceTypes: IResourceType[],
    sellingModels: ISellingModel[]
}

const ResourcesEditorModal = (props: ResourcesEditorModalProps) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const emptyFormData: IResource = {
        _id: '',
        name: '',
        description: '',
        resourceType_id: '',
        active: true,
        datas: {},
        sellingModel_ids: []
    }

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<IResource>(emptyFormData);
    const [selectedResourceType, setSelectedResourceType] = useState<IResourceType | null>(null);

    const isEdition = (props.editResource) ? true : false;

    const loadResource = (resource: IResource) => {
        if (resource._id) {
            const formData = { ...emptyFormData, ...resource };
            setFormData(formData);
        }
    }

    useEffect(() => {
        if (props.editResource)
            loadResource(props.editResource);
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
        const resourceToPost: IResource = {
            ...formData
        };

        if (formData._id)
            resourceToPost._id = formData._id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');


        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/resource', { resource: resourceToPost }).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource._id) {
                createdResource._id = res.data._id;
            }
            if (props.onSave)
                props.onSave(createdResource);

            notify.success(i18next.t(isEdition ? 'ResourceEditor.msgResourceModified' : 'ResourceEditor.msgResourceCreated'));
            handleClear();

        }).catch((err) => {
            if (err?.response?.data?.error === 'Barcode already in use')
                notify.error(i18next.t('ResourceEditor.msgBarcodeInUse'));
            else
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

    const handleTypeChange = (event: any) => {
        const newFormData: any = { ...formData };
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        newFormData[field] = event.target.value;

        let resourceType = props.resourceTypes.find(item => item._id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);
        newFormData.datas = {};
        if (resourceType) {
            resourceType.dataModels.forEach(item => {
                switch (item.type) {
                    case "boolean":
                        const bdata: IBooleanData = { type: item.type, value: false };
                        newFormData.datas[item._id] = bdata as IData;
                        break;
                    case "string":
                        const sdata: IStringData = { type: item.type, value: "" };
                        newFormData.datas[item._id] = sdata as IData;
                        break;
                    case "number":
                        const ndata: INumberData = { type: item.type, value: "" };
                        newFormData.datas[item._id] = ndata as IData;
                        break;
                    case "length":
                        const ledata: ILengthData = { type: item.type, value: "", unit: item.defaultUnit ? item.defaultUnit : 'm' };
                        newFormData.datas[item._id] = ledata as IData;
                        break;
                    case "surface":
                        const sudata: ISurfaceData = { type: item.type, width: "", length: '', unit: item.defaultUnit ? item.defaultUnit : 'm' };
                        newFormData.datas[item._id] = sudata as IData;
                        break;
                    case "volume":
                        const vdata: IVolumeData = { type: item.type, width: "", length: '', height: '', unit: item.defaultUnit ? item.defaultUnit : 'm' };
                        newFormData.datas[item._id] = vdata as IData;
                        break;
                    case "combobox":
                        const cdata: IComboBoxData = { type: item.type, value: "" };
                        newFormData.datas[item._id] = cdata as IData;
                        break;
                    case "combobox_multiple":
                        const cmdata: IComboBoxMultipleData = { type: item.type, value: [] };
                        newFormData.datas[item._id] = cmdata as IData;
                        break;
                }
            });
        }

        //Add Type member


        setFormData(newFormData);
    }

    const handleStatusCheckChange = (event: any) => {
        const newFormData: any = { ...formData };
        newFormData.status = event.target.checked ? 'enabled' : 'disabled';
        setFormData(newFormData);
    }

    const handleDataChange = (key: string, newData: IData) => {
        const newFormData: any = { ...formData };
        newFormData.datas[key] = newData;
        setFormData(newFormData);

    }

    const getDataModel = (_id: string): IDataModel => {
        if (selectedResourceType) {
            const dataModel = selectedResourceType.dataModels.find(item => item._id === _id);
            if (dataModel)
                return dataModel;
        }
        return { _id: '', order: -1, name: '', type: 'string' }
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    const formatSecondaryText = (sellingModel: ISellingModel) => {
        if (sellingModel.sellingSchedule.type === 'daily') {
            return moment(sellingModel.sellingSchedule.startDate).format('YYYY-MM-DD') + ' ' + i18next.t('SellingModelView.to') + ' ' +
                moment(sellingModel.sellingSchedule.endDate).format('YYYY-MM-DD')
        }
        return '';
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ResourceEditor.titleEditResource' /> : <Trans i18nKey='ResourceEditor.titleCreateResource' />}</DialogTitle>
            <DialogContent className={classes.root}>
                <Grid container spacing={1}>

                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ResourceEditor.general' /></Typography>
                    </Grid>
                    <Grid item container xs={6} spacing={1}>
                        <Grid item xs={12}>
                            <TextField id="name" fullWidth label={i18next.t('ResourceEditor.name')} size='small'
                                value={formData.name} onChange={handleChange} variant="filled" required error={isError('name', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="description" fullWidth label={i18next.t('ResourceEditor.description')} size='small' multiline
                                rows={4} value={formData.description} onChange={handleChange} variant="filled" error={isError('description', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField name="resourceType_id" value={formData.resourceType_id} label={i18next.t('ManageResourceView.resourceType')}
                                onChange={handleTypeChange} select fullWidth size='small'>
                                {props.resourceTypes.map(item => { return <MenuItem value={item._id}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                    </Grid>
                    <Grid item xs={6}>
                        <ListPicker itemKey={'_id'} items={props.sellingModels} selectedItemIds={formData.sellingModel_ids} minListHeight={155}
                            noItemLabel={i18next.t('ManageResourceView.msgNoSellingModelSelected')} label={i18next.t('ManageResourceView.sellingModel')}
                            onChange={(selectedIds) => setFormData({ ...formData, sellingModel_ids: selectedIds })}
                            renderListItem={(item: ISellingModel) => { return { primaryLabel: item.name, secondaryLabel: formatSecondaryText(item) } }}
                            renderComboItem={(item: ISellingModel) => { return item.name; }} />
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ResourceEditor.specification' /></Typography>
                    </Grid>
                    {
                        Object.keys(formData.datas).length ?
                            Object.keys(formData.datas).map(key => {
                                return <DataEditor data={formData.datas[key]} _id={key} dataModel={getDataModel(key)} onChange={handleDataChange}></DataEditor>
                            })
                            : <Grid item xs={12}><Typography variant='caption' color='text.disabled'><Trans i18nKey='ResourceEditor.msgNoSpecification' /></Typography></Grid>
                    }
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default ResourcesEditorModal