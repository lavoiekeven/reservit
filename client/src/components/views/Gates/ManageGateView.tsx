import { Button, Grid, Paper, TextField, Typography, IconButton } from '@mui/material'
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
import GateEditorModal from './GateEditorModal';
import { IGate } from '../../../data/IGate';
import EditIcon from '@mui/icons-material/Edit';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteIcon from '@mui/icons-material/Delete';
import { makeStyles } from '../../hooks/makeStyles';

const maxViewWidth = 1200;
var doit: any;

const useStyles = makeStyles()(() => ({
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
        padding: 10,
        marginBottom: 5
    },
    search: {
        display: 'flex',
        paddingTop: '8px',
        paddingBottom: '8px',
        justifyContent: 'flex-end'
    },
}));

interface ManageGateViewProps {
}

function ManageGateView(props: ManageGateViewProps) {
    const { classes } = useStyles();
    const notify = useNotify();
    //const confirm = useConfirm();

    const [gates, setGates] = useState<IGate[]>([]);

    const [editGate, setEditGate] = useState<IGate | null>(null);
    const [openGateEditor, setOpenGateEditor] = useState(false);

    const update = () => {

        request().get('/gate').then((res) => {
            setGates(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setGates([]);
            else
                notify.error(i18next.t('GateEditor.msgNoGateFound'));
        });
    }

    //Force recalculate table size on first render
    useEffect(() => {
        update();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props]);

    const handleAdd = () => {
        setEditGate(null);
        setOpenGateEditor(true);
    }

    const handleDelete = (e: React.MouseEvent<HTMLElement>, gate: IGate) => {
        /*confirm({
            description: i18next.t('GateEditor.msgConfirmDelete'),
            confirmationText: i18next.t('buttons.yes'),
            cancellationText: i18next.t('buttons.no')
        }).then(() => {
            request().delete('/gate/' + gate._id).then((res) => {
                update();
            }).catch((err) => {
                console.error(err);
            });
        })*/
    }

    const handleEdit = (e: React.MouseEvent<HTMLElement>, gate: IGate) => {

    }

    const handleGateOpen = (e: React.MouseEvent<HTMLElement>, gate: IGate) => {
        e.preventDefault();
        request().post('/gate/' + gate._id, { action: 'OPEN' }).then((res) => {
            update();
        }).catch((err) => {
            console.error(err);
        });
    }

    const handleGateClose = (e: React.MouseEvent<HTMLElement>, gate: IGate) => {
        e.preventDefault();
        request().post('/gate/' + gate._id, { action: 'CLOSE' }).then((res) => {
            update();
        }).catch((err) => {
            console.error(err);
        });
    }

    let gateWidgets = gates.map(gate => {
        return <Grid item sm={6}>
            <Paper className={classes.searchGrid}>
                <div>
                    <Grid container spacing={1}>
                        <Grid item sm={9}>
                            <Typography variant='h5'>{gate.name + ' - ' + gate.location + ' (' + gate.status + ')'}</Typography>
                        </Grid>
                        <Grid item sm={2}>
                            <Button className={classes.headerButtons} variant='contained' color='primary' onClick={e => handleGateOpen(e, gate)}><Trans i18nKey='buttons.open' /></Button>
                            <Button className={classes.headerButtons} variant='contained' color='primary' onClick={e => handleGateClose(e, gate)}><Trans i18nKey='buttons.close' /></Button>
                        </Grid>
                        <Grid item sm={1}>
                            <IconButton aria-label="delete" size="small" onClick={e => handleEdit(e, gate)}>
                                <EditIcon fontSize="inherit" />
                            </IconButton>
                            <IconButton aria-label="delete" size="small" onClick={e => handleDelete(e, gate)}>
                                <DeleteIcon fontSize="inherit" />
                            </IconButton>
                        </Grid>

                    </Grid>
                </div>
            </Paper>

        </Grid>;
    });

    return (
        <div style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("GateEditor.title")} className={classes.header} >
                <Button className={classes.headerButtons} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>

                <IconButton aria-label="Refresh" size="small" onClick={update}>
                    <RefreshIcon fontSize="inherit" />
                </IconButton>
            </Header>
            <div style={{ paddingTop: 150, width: '100%' }}>
                <div style={{ margin: 'auto', width: maxViewWidth, height: '100%' }}>
                    {gateWidgets}
                </div>
            </div>
            <GateEditorModal open={openGateEditor} editGate={editGate} onAbort={() => { setOpenGateEditor(false); }} onSave={() => { setOpenGateEditor(false); update(); }} />
        </div>
    )
}

export default ManageGateView

