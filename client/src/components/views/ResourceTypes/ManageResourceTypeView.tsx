import { Box, Button, FormControl, Grid, IconButton, InputLabel, MenuItem, Paper, Select, TextField, Tooltip, useTheme } from '@mui/material'

import React from 'react'
import Header from '../../Header';
import i18next from 'i18next';
import { Trans } from 'react-i18next';
import { useState } from 'react';
import { useNotify } from '../../Notify/NotifyProvider'
import request from '../../../helpers/myAxios'
import { useEffect, useRef } from 'react';
import ResourceTypeEditorModal from './ResourceTypeEditorModal';

import StyledReactDataGrid, { handleExportToCsv } from '../../tables/StyledReactDataGrid'
import { useCallback } from 'react';
import { TypeComputedProps, TypeOnSelectionChangeArg } from '@inovua/reactdatagrid-community/types/TypeDataGridProps';
import { MutableRefObject } from 'react';
import { SaveAlt } from '@mui/icons-material';
import { useConfirm } from '../../modals/ConfirmModal';
import { makeStyles } from '../../hooks/makeStyles';
import { IResourceType } from '../../../data/IResource';

var doit: any;

const useStyles = makeStyles()({
    headerButtons: {
        marginLeft: '4px',
        marginRight: '4px'
    },
});

interface ManageResourceTypesViewProps {
}

function ManageResourceTypeView(props: ManageResourceTypesViewProps) {
    const { classes } = useStyles();
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();
    const parentRef = useRef<HTMLDivElement>(null);

    const initialFilter: any = { name: '', objectType: '' }
    const [gridRef, setGridRef] = useState<MutableRefObject<TypeComputedProps> | null>(null);
    const [filter, setFilter] = useState<any>(initialFilter);
    const [resourceRows, setResourceRows] = useState<IResourceType[]>([]);
    const [selectedResource, setSelectedResource] = useState<IResourceType | null>(null);

    const [editResource, setEditResource] = useState<IResourceType | null>(null);
    const [openResourceEditor, setOpenResourceEditor] = useState(false);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/resourcetype', { params: params }).then((res) => {
            setResourceRows(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setResourceRows([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }

    const forceRender = () => {
        setResourceRows([...resourceRows]);
    }

    //Force recalculate table size on first render
    useEffect(() => {
        forceRender();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parentRef]);

    useEffect(() => {
        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    //Force redraw on browser size change
    window.onresize = function () {
        clearTimeout(doit);
        doit = setTimeout(() => { forceRender(); }, 100);
    };

    const handleReset = () => {
        setFilter(initialFilter);
        setResourceRows([]);
        setSelectedResource(null);
    }

    const handleChange = (event: any) => {
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        setFilter({ ...filter, [field]: event.target.value });
    }

    const handleKeyPress = (e: any) => {
        if (e.key === 'Enter')
            handleSearch();
    }

    const handleAdd = () => {
        setEditResource(null);
        setOpenResourceEditor(true);
    }

    const handleDelete = () => {
        if (selectedResource) {
            confirm({
                description: i18next.t('ManageResourceTypeView.msgConfirmDelete'),
                confirmationText: i18next.t('buttons.yes'),
                cancellationText: i18next.t('buttons.no')
            }).then(() => {
                request().delete('/resourcetype/' + selectedResource._id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('ManageResourceTypeView.msgResourceDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('ManageResourceTypeView.msgNoResourceFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedResource) {
            setEditResource(selectedResource);
            setOpenResourceEditor(true);
        }
    }

    let parentHeight = 500;
    if (parentRef && parentRef.current && parentRef.current.offsetHeight)
        parentHeight = parentRef.current.offsetHeight;

    const columns = [
        { name: 'name', defaultFlex: 1, header: i18next.t('ManageResourceTypeView.name') },
        { name: 'description', defaultFlex: 1, header: i18next.t('ManageResourceTypeView.description') }
    ];

    const handleSelectionChange = useCallback(({ data, selected }: TypeOnSelectionChangeArg) => {
        if (Array.isArray(data))
            setSelectedResource(data.length ? data[0] : null);
        else
            setSelectedResource(data as any);
    }, [])

    const onDoubleRowClick = useCallback((rowProps, event) => {
        if (rowProps.data) {
            setEditResource(rowProps.data);
            setOpenResourceEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ManageResourceTypeView.title")} >
                <Button className={classes.headerButtons} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="name" fullWidth label={i18next.t('ManageResourceTypeView.name')} size='small'
                                value={filter.name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='buttons.search' /></Button>
                            <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='buttons.reset' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box sx={{ flexGrow: 1, width: '100%', height: '100%', px: 2 }} ref={parentRef}>
                <StyledReactDataGrid
                    handle={setGridRef}
                    idProperty="_id"
                    columns={columns}
                    style={{ height: parentHeight - 5 }}
                    dataSource={resourceRows}
                    enableSelection
                    onSelectionChange={handleSelectionChange}
                    onDoubleRowClick={onDoubleRowClick}
                    selected={selectedResource}
                />
            </Box>
            <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                <Box style={{ flexGrow: 1 }} />
                <Button disabled={selectedResource === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button>
                <Button disabled={selectedResource === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='buttons.edit' /></Button>
            </Box>
            <ResourceTypeEditorModal open={openResourceEditor} editResourceType={editResource} onAbort={() => { setOpenResourceEditor(false); }} onSave={() => { setOpenResourceEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default ManageResourceTypeView

