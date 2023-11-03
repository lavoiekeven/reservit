import React, { SyntheticEvent, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, Chip, FormControl, InputLabel, MenuItem, OutlinedInput, Select, IconButton, InputAdornment, Autocomplete, AutocompleteChangeDetails, AutocompleteChangeReason } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { DataModel, ResourceType, DataTypes, Units } from '../../../types/Resource';
import { v4 as uuidv4 } from 'uuid';

const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
const DATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];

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

export interface ResourceTypeEditorModalProps {
    open?: boolean,
    onSave?: (object: ResourceType) => void,
    onAbort?: () => void,
    editResourceType?: ResourceType | null
}

interface IFormData {
    id: string,
    name: string,
    description: string,
    data_models: DataModel[]
}

const ResourceTypeEditorModal = (props: ResourceTypeEditorModalProps) => {
    const notify = useNotify();
    const emptyFormData: IFormData = {
        id: '',
        name: '',
        description: '',
        data_models: []
    }

    const [inputValue, setInputValue] = React.useState('');

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<IFormData>(emptyFormData);

    const isEdition = (props.editResourceType) ? true : false;

    const loadResource = (resourceType: ResourceType) => {
        if (resourceType) {
            const formData: IFormData = { ...emptyFormData, ...resourceType };
            formData.data_models.forEach(item => {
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
        newFormData.data_models.push({ uuid: uuidv4(), name: "", type: "string", });
        setFormData(newFormData);
    }

    const handleRemoveDataAttribute = (uuid: string) => {
        let newFormData = { ...formData }
        newFormData.data_models = newFormData.data_models.filter(item => item.uuid != uuid);
        setFormData(newFormData);
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        const resourceToPost: ResourceType = {
            ...formData
        };

        if (formData.id)
            resourceToPost.id = formData.id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        formData.data_models.forEach(item => {
            if (!item.name)
                newErrors.push(item.uuid);
        })

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/resourcetype', resourceToPost).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource.id) {
                createdResource.id = res.data.id;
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

    const handleDataChange = (uuid: string, attribute: string, value: string) => {
        const newFormData: IFormData = { ...formData };
        newFormData.data_models.forEach((item: DataModel) => {
            if (item.uuid === uuid) {
                if (attribute === "name")
                    item[attribute] = value;
                else if (attribute === "type")
                    item[attribute] = value as DataTypes;
                else if (attribute === "default_unit")
                    item[attribute] = value as Units;
            }
        });
        setFormData(newFormData);
    }

    const handleChangePossibleValues = (uuid: string, value: string[]) => {

        const newFormData: IFormData = { ...formData };
        newFormData.data_models.forEach((item: DataModel) => {
            if (item.uuid === uuid) {
                item.values = value;
            }
        });
        setFormData(newFormData);
    }

    const handleBarcodesBlur = (dataAttribute: DataModel) => {
        if (inputValue && dataAttribute.values && dataAttribute.values.includes(inputValue)) {
            dataAttribute.values.push(inputValue);
            setFormData({ ...formData });
            setInputValue('');
        }
    }

    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    const getAdditionalTypeComponent = (dataAttribute: DataModel) => {
        if (dataAttribute.type === 'length' || dataAttribute.type === 'surface' || dataAttribute.type === 'volume') {
            return [<Grid item xs={3}>
                <TextField name="defaultUnit" fullWidth label={i18next.t('ResourceTypeEditor.defaultUnit')} size='small'
                    value={dataAttribute.default_unit ? dataAttribute.default_unit : ''}
                    onChange={e => handleDataChange(dataAttribute.uuid, "defaultUnit", e.target.value)} variant="filled" select>
                    {UNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                </TextField>
            </Grid>,
            <Grid item xs={2} />
            ];
        }
        else if (dataAttribute.type === 'combobox' || dataAttribute.type === 'combobox_multiple') {
            return <Grid item xs={5}>
                <Autocomplete size="small" multiple id={dataAttribute.uuid} options={[]} freeSolo
                    value={dataAttribute.values ? dataAttribute.values : []}
                    onChange={(event: any, value: any, reason: any, details: any) => handleChangePossibleValues(dataAttribute.uuid, value)}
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
            <DialogContent sx={{ width: '100%', pt: 2 }}>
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
                        {formData.data_models.map(item => {
                            return <Grid item container spacing={1} xs={12}>
                                <Grid item xs={3}>
                                    <TextField id={item.uuid} fullWidth label={i18next.t('ResourceTypeEditor.name')} size='small'
                                        value={item.name} onChange={e => handleDataChange(item.uuid, "name", e.target.value)} required variant="filled"
                                        error={isError(item.uuid)} />
                                </Grid>
                                <Grid item xs={3}>
                                    <TextField name="type" fullWidth label={i18next.t('ResourceTypeEditor.dataAttributeType')} size='small'
                                        value={item.type} onChange={e => handleDataChange(item.uuid, "type", e.target.value)} variant="filled" select>
                                        {DATA_TYPE.map(item => <MenuItem key={item} value={item}>{i18next.t('DataType.' + item)}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                {getAdditionalTypeComponent(item)}
                                <Grid item xs={1}>
                                    <IconButton aria-label="delete" onClick={e => handleRemoveDataAttribute(item.uuid)} size='large'>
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