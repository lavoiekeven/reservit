import { Box, Button, Grid, IconButton, Paper, TextField, Tooltip } from '@mui/material'
import React from 'react'
import Header from '../../Header';
import i18next from 'i18next';
import { Trans } from 'react-i18next';
import { useState } from 'react';
import { IUser } from '../../../data/IUser';
import { useNotify } from '../../Notify/NotifyProvider'
import request from '../../../helpers/myAxios'
import { useRef } from 'react';
import { useEffect } from 'react';
import UserEditorModal from './CardEditorModal';
//import { useConfirm } from 'material-ui-confirm';

import StyledReactDataGrid, { handleExportToCsv } from '../../tables/StyledReactDataGrid'
import { useCallback } from 'react';
import { TypeComputedProps, TypeOnSelectionChangeArg } from '@inovua/reactdatagrid-community/types/TypeDataGridProps';
import { MutableRefObject } from 'react';
import { SaveAlt } from '@mui/icons-material';
import { makeStyles } from '../../hooks/makeStyles';

const maxViewWidth = 1200;
var doit: any;

const useStyles = makeStyles()({
    root: {
        margin: 'auto',
        marginTop: '0px'
    },
    headerButtons: {
        marginLeft: '4px',
        marginRight: '4px'
    },
    view: {
        position: 'absolute',
        paddingTop: 150,
        left: '50%',
        transform: 'translate(-50%, 0)',
        height: '100%',
        backgroundColor: 'red'
    },
    header: {
        position: 'fixed'
    },
    searchGrid: {
        width: maxViewWidth,
        padding: 10
    },
    search: {
        display: 'flex',
        paddingTop: '8px',
        paddingBottom: '8px',
        justifyContent: 'flex-end'
    },
});

interface IUserRow {
    user: IUser,
    id?: string,
    firstName?: string,
    lastName?: string,
    email?: string,
    username?: string
}

interface ManageUserViewProps {
}

function ManageUserView(props: ManageUserViewProps) {
    const { classes } = useStyles();
    const notify = useNotify();
    //const confirm = useConfirm();
    const parentRef = useRef<HTMLDivElement>(null);

    const initialFilter: any = { firstName: '', lastName: '', email: '', username: '' }
    const [gridRef, setGridRef] = useState<MutableRefObject<TypeComputedProps> | null>(null);
    const [filter, setFilter] = useState<any>(initialFilter);
    const [userRows, setUserRows] = useState<IUserRow[]>([]);
    const [selectedUserId, setSelectedUserId] = useState<any>(null);

    const [editUsers, setEditUser] = useState<IUser | null>(null);
    const [openUserEditor, setOpenUserEditor] = useState(false);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/user', { params: params }).then((res) => {
            setUserRows(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setUserRows([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }

    const forceRender = () => {
        setUserRows([...userRows]);
    }

    //Force recalculate table size on first render
    useEffect(() => {
        forceRender();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parentRef]);

    //Force redraw on browser size change
    window.onresize = function () {
        clearTimeout(doit);
        doit = setTimeout(() => { forceRender(); }, 100);
    };

    const handleReset = () => {
        setFilter(initialFilter);
        setUserRows([]);
    }

    const handleChange = (event: any) => {
        if (event.target.id === 'typeId')
            setFilter({ [event.target.id]: event.target.value });
        else
            setFilter({ ...filter, [event.target.id]: event.target.value });
    }

    const handleKeyPress = (e: any) => {
        if (e.key === 'Enter')
            handleSearch();
    }

    const handleAdd = () => {
        setEditUser(null);
        setOpenUserEditor(true);
    }

    const handleDelete = () => {
        if (selectedUserId) {
            /*confirm({
                description: i18next.t('ManageUserView.msgConfirmDelete'),
                confirmationText: i18next.t('buttons.yes'),
                cancellationText: i18next.t('buttons.no')
            }).then(() => {
                request().delete('/user/' + selectedUserId).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('ManageUserView.msgUserDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('ManageUserView.msgNoUserFound'));
                });
            })*/
        }
    }

    const handleEdit = () => {
        if (selectedUserId) {
            const userRowFound = userRows.find((userRow) => userRow.id === selectedUserId)

            if (userRowFound?.user) {
                setEditUser(userRowFound.user);
                setOpenUserEditor(true);
            }
        }
    }

    let parentHeight = 500;
    if (parentRef && parentRef.current && parentRef.current.offsetHeight)
        parentHeight = parentRef.current.offsetHeight;

    const columns = [
        { name: 'firstName', defaultFlex: 1, header: i18next.t('ManageUserView.firstName') },
        { name: 'lastName', defaultFlex: 1, header: i18next.t('ManageUserView.lastName') },
        { name: 'email', defaultFlex: 1, header: i18next.t('ManageUserView.email') },
        { name: 'username', defaultFlex: 1, header: i18next.t('ManageUserView.username') },
        { name: 'status', header: i18next.t('ManageUserView.status'), defaultWidth: 80 }
    ];

    const handleSelectionChange = useCallback(({ selected }: TypeOnSelectionChangeArg) => {
        setSelectedUserId(selected)
    }, [])

    const onDoubleRowClick = useCallback((rowProps, event) => {
        if (rowProps.data && rowProps.data?.user) {
            setEditUser(rowProps.data.user);
            setOpenUserEditor(true);
        }
    }, [])


    const handleExport = () => {
        handleExportToCsv(gridRef, 'exportUsers.csv');
    }

    return (
        <Box sx={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ManageUserView.title")} className={classes.header} >
                <Button className={classes.headerButtons} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <div style={{ paddingTop: 150, width: '100%' }}>
                <div style={{ margin: 'auto', width: maxViewWidth, height: '100%' }}>
                    <Paper className={classes.searchGrid}>
                        <Grid container spacing={1}>
                            <Grid item xs={4}>
                                <TextField id="firstName" fullWidth label={i18next.t('ManageUserView.firstName')} size='small'
                                    value={filter.firstName} onChange={handleChange} variant="outlined" onKeyDown={handleKeyPress} />
                            </Grid>
                            <Grid item xs={4}>
                                <TextField id="lastName" fullWidth label={i18next.t('ManageUserView.lastName')} size='small'
                                    value={filter.lastName} onChange={handleChange} variant="outlined" onKeyDown={handleKeyPress} />
                            </Grid>
                            <Grid item xs={4}>
                                <TextField id="username" fullWidth label={i18next.t('ManageUserView.username')} size='small'
                                    value={filter.username} onChange={handleChange} variant="outlined" onKeyDown={handleKeyPress} />
                            </Grid>
                            <Grid item xs={4}>
                                <TextField id="email" fullWidth label={i18next.t('ManageUserView.email')} size='small'
                                    value={filter.email} onChange={handleChange} variant="outlined" onKeyDown={handleKeyPress} />
                            </Grid>

                            <Grid item xs={12} className={classes.search}>
                                <Button variant='contained' onClick={handleSearch}><Trans i18nKey='buttons.search' /></Button>
                                <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='buttons.reset' /></Button>
                            </Grid>
                        </Grid>
                    </Paper>
                </div>
            </div>
            <div style={{ flexGrow: 1, width: '100%', overflow: 'hidden', padding: 10, textAlign: 'center' }}>
                <div style={{ margin: 'auto', width: maxViewWidth, height: '100%' }} ref={parentRef}>
                    <StyledReactDataGrid
                        handle={setGridRef}
                        idProperty="id"
                        columns={columns}
                        style={{ height: parentHeight - 40 }}
                        dataSource={userRows}
                        enableSelection
                        onSelectionChange={handleSelectionChange}
                        onDoubleRowClick={onDoubleRowClick}
                        selected={selectedUserId}
                    />
                    <div className={classes.search}>
                        <div style={{ flexGrow: 1 }} />
                        <Button disabled={selectedUserId ? false : true} style={{ marginLeft: '8px' }} variant='contained' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button>
                        <Button disabled={selectedUserId ? false : true} style={{ marginLeft: '8px' }} variant='contained' onClick={handleEdit}><Trans i18nKey='buttons.edit' /></Button>
                    </div>
                </div>
            </div>
            <UserEditorModal open={openUserEditor} editUser={editUsers} onAbort={() => { setOpenUserEditor(false); }} onSave={() => { setOpenUserEditor(false); handleSearch(); }} />
        </Box>
    )
}

export default ManageUserView

