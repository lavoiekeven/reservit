import { Box, Button, Grid, Paper, TextField, useTheme } from '@mui/material';

import i18next from 'i18next';
import { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';
import ResourceTypeEditorModal from './ResourceTypeEditorModal';

import React, { useCallback } from 'react';
import { ResourceType } from '../../../../types/Resource';
import { useConfirm } from '../../../modals/ConfirmModal';

import { AllCommunityModule, ColDef, ModuleRegistry, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
ModuleRegistry.registerModules([AllCommunityModule]);


function ManageResourceTypeView() {
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();

    const initialFilter: any = { name: '', objectType: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [resourceRows, setResourceRows] = useState<ResourceType[]>([]);
    const [selectedResource, setSelectedResource] = useState<ResourceType | null>(null);

    const [editResource, setEditResource] = useState<ResourceType | null>(null);
    const [openResourceEditor, setOpenResourceEditor] = useState(false);

    const [colDefs, setColDefs] = useState<ColDef<ResourceType, any>[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/resourcetype', { params: params }).then((res) => {
            setResourceRows(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setResourceRows([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }




    useEffect(() => {
        setColDefs([
            { headerName: i18next.t('ManageResourceTypeView.name'), valueGetter: p => p.data?.name },
            { headerName: i18next.t('ManageResourceTypeView.alias'), valueGetter: p => p.data?.alias },
            { headerName: i18next.t('ManageResourceTypeView.description'), valueGetter: p => p.data?.description, flex: 1 },
        ]);

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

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
                request().delete('/api/resourcetype/' + selectedResource.id).then((res) => {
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

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<ResourceType>) => {
        const resourceTypes: ResourceType[] = event.api.getSelectedRows();
        setSelectedResource(resourceTypes.length ? resourceTypes[0] : null);
    }, []);

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<ResourceType>) => {
        if (event.data) {
            setEditResource(event.data);
            setOpenResourceEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ManageResourceTypeView.title")} >
                <Button sx={{ mr: 2, ml: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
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
            <Box className="ag-theme-quartz" sx={{ flexGrow: 1, px: 2, pb: 1 }}>
                <AgGridReact
                    rowData={resourceRows}
                    columnDefs={colDefs}
                    rowSelection={{
                        mode: 'singleRow',
                        checkboxes: false,
                        enableClickSelection: true,
                    }}
                    onSelectionChanged={handleSelectionChange}
                    onRowDoubleClicked={handleDoubleClicked}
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

