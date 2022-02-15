import React, { SyntheticEvent, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, Chip, FormControl, InputLabel, MenuItem, OutlinedInput, Select, IconButton, InputAdornment, Autocomplete, AutocompleteChangeDetails, AutocompleteChangeReason } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { makeStyles } from '../../hooks/makeStyles';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { IUNIT_TYPE, IDATA_TYPE, IDataModel, IResourceType, IDataTypes, IUnits } from '../../../data/IResource';
import { v4 as uuidv4 } from 'uuid';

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

export interface ResourceTypeEditorModalProps {
    open?: boolean,
    onSave?: (object: IResourceType) => void,
    onAbort?: () => void,
    editResourceType?: IResourceType | null
}

interface IFormData {
    _id: string,
    name: string,
    description: string,
    dataModels: IDataModel[]
}

const ResourceTypeEditorModal = (props: ResourceTypeEditorModalProps) => {
    const { classes } = useStyles();
    const notify = useNotify();
    const emptyFormData: IFormData = {
        _id: '',
        name: '',
        description: '',
        dataModels: []
    }

    const [inputValue, setInputValue] = React.useState('');

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<IFormData>(emptyFormData);

    const isEdition = (props.editResourceType) ? true : false;

    const loadResource = (resourceType: IResourceType) => {
        if (resourceType) {
            const formData: IFormData = { ...emptyFormData, ...resourceType };
            formData.dataModels.forEach(item => {
                if (!item.uuid)
                    item.uuid = uuidv4();
            });
            setFormData(formData);
        }
    }

    useEffect(() => {
        if (props.editResourceType)
            loadResource(props.editResourceType);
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

    const handleAddDataAttribute = () => {
        const newFormData: IFormData = { ...formData };
        newFormData.dataModels.push({ uuid: uuidv4(), order: newFormData.dataModels.length, name: "", type: "string", });
        setFormData(newFormData);
    }

    const handleRemoveDataAttribute = (order: number) => {
        let newFormData = { ...formData }
        newFormData.dataModels = newFormData.dataModels.filter(item => item.order != order);
        newFormData.dataModels = newFormData.dataModels.map((item, idx) => { item.order = idx; return item; })
        setFormData(newFormData);
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        const resourceToPost: IResourceType = {
            ...formData
        };

        if (formData._id)
            resourceToPost._id = formData._id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        formData.dataModels.forEach(item => {
            if (!item.name)
                newErrors.push(item.order + 'name');
        })

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/resourcetype', { resourceType: resourceToPost }).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource._id) {
                createdResource._id = res.data._id;
            }
            if (props.onSave)
                props.onSave(createdResource);

            notify.success(i18next.t(isEdition ? 'ResourceTypeEditor.msgResourceModified' : 'ResourceTypeEditor.msgResourceCreated'));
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

    const handleDataChange = (order: String, attribute: string, value: string) => {
        const newFormData: IFormData = { ...formData };
        newFormData.dataModels.forEach((item: IDataModel) => {
            if (item.order.toString() === order) {
                if (attribute === "name")
                    item[attribute] = value;
                else if (attribute === "type")
                    item[attribute] = value as IDataTypes;
                else if (attribute === "defaultUnit")
                    item[attribute] = value as IUnits;
            }
        });
        setFormData(newFormData);
    }

    const handleChangePossibleValues = (order: number, value: string[]) => {

        const newFormData: IFormData = { ...formData };
        newFormData.dataModels.forEach((item: IDataModel) => {
            if (item.order === order) {
                item.values = value;
            }
        });
        setFormData(newFormData);
    }

    const handleBarcodesBlur = (dataAttribute: IDataModel) => {
        if (inputValue && dataAttribute.values && dataAttribute.values.includes(inputValue)) {
            dataAttribute.values.push(inputValue);
            setFormData({ ...formData });
            setInputValue('');
        }
    }

    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    const getAdditionalTypeComponent = (dataAttribute: IDataModel) => {
        if (dataAttribute.type === 'length' || dataAttribute.type === 'surface' || dataAttribute.type === 'volume') {
            return [<Grid item xs={3}>
                <TextField name="defaultUnit" fullWidth label={i18next.t('ResourceTypeEditor.defaultUnit')} size='small'
                    value={dataAttribute.defaultUnit ? dataAttribute.defaultUnit : ''}
                    onChange={e => handleDataChange(dataAttribute.order.toString(), "defaultUnit", e.target.value)} variant="filled" select>
                    {IUNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                </TextField>
            </Grid>,
            <Grid item xs={2} />
            ];
        }
        else if (dataAttribute.type === 'combobox' || dataAttribute.type === 'combobox_multiple') {
            return <Grid item xs={5}>
                <Autocomplete size="small" multiple id={dataAttribute.order.toString()} options={[]} freeSolo
                    value={dataAttribute.values ? dataAttribute.values : []}
                    onChange={(event: any, value: any, reason: any, details: any) => handleChangePossibleValues(dataAttribute.order, value)}
                    onBlur={(e) => handleBarcodesBlur(dataAttribute)}
                    renderTags={(value: string[], getTagProps) =>
                        value.map((option: string, index: number) => (
                            <Chip variant="outlined" label={option} {...getTagProps({ index })} />
                        ))
                    }
                    renderInput={(params) => (
                        <TextField
                            {...params}
                            variant="outlined"
                            label={i18next.t('ResourceTypeEditor.possibleValues')}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                        />
                    )}
                />
            </Grid>
        }

        return <Grid item xs={5} />
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ResourceTypeEditor.titleEditResource' /> : <Trans i18nKey='ResourceTypeEditor.titleCreateResource' />}</DialogTitle>
            <DialogContent className={classes.root}>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid item container spacing={1} xs={12}>
                        <Grid item xs={12}>
                            <Typography sx={{}} variant='overline' color='primary'><Trans i18nKey='ResourceTypeEditor.general' /></Typography>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="name" fullWidth label={i18next.t('ResourceTypeEditor.name')} size='small'
                                value={formData.name} onChange={handleChange} variant="filled" required error={isError('name')} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="description" fullWidth label={i18next.t('ResourceTypeEditor.description')} size='small' multiline
                                rows={4} value={formData.description} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid item xs={12}>
                            <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='ResourceTypeEditor.attributes' /></Typography>
                        </Grid>
                        {formData.dataModels.map(item => {
                            return <Grid item container spacing={1} xs={12}>
                                <Grid item xs={3}>
                                    <TextField id={"name" + item.order} fullWidth label={i18next.t('ResourceTypeEditor.name')} size='small'
                                        value={item.name} onChange={e => handleDataChange(item.order.toString(), "name", e.target.value)} required variant="filled"
                                        error={isError(item.order + 'name')} />
                                </Grid>
                                <Grid item xs={3}>
                                    <TextField name="type" fullWidth label={i18next.t('ResourceTypeEditor.dataAttributeType')} size='small'
                                        value={item.type} onChange={e => handleDataChange(item.order.toString(), "type", e.target.value)} variant="filled" select>
                                        {IDATA_TYPE.map(item => <MenuItem key={item} value={item}>{i18next.t('DataType.' + item)}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                {getAdditionalTypeComponent(item)}
                                <Grid item xs={1}>
                                    <IconButton aria-label="delete" onClick={e => handleRemoveDataAttribute(item.order)} size='large'>
                                        <DeleteIcon />
                                    </IconButton>
                                </Grid>
                            </Grid>
                        })}
                        <Grid item xs={12}>
                            <Button variant='contained' onClick={handleAddDataAttribute}><Trans i18nKey='buttons.addAttribute' /></Button>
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

export default ResourceTypeEditorModal