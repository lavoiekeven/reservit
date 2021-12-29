import { Grid, Typography } from "@mui/material";
import React from "react";
import { getThemeType } from '../helpers/session'
import { makeStyles } from "./hooks/makeStyles";

const useStyle = makeStyles()(theme => ({
    wrapper: {
        zIndex: theme.zIndex.drawer + 1,
        backgroundColor: getThemeType() === "dark" ? "#252525" : theme.palette.primary.dark,
        borderBottom: '1px solid gray',
    },
    header: {
        padding: theme.spacing(1),
        color: "#EEE",
    },
    actions: {
        padding: '8px',
        alignItems: 'center',
        justifyContent: 'flex-end'
    }
}));

interface HeaderProps {
    title: string,
    children?: React.ReactNode,
    className?: string,
}

export default function Header(props: HeaderProps) {
    const { classes } = useStyle();
    return (
        <Grid container item xs={12} className={`${classes.wrapper} ${props.className}`} alignItems={"center"} justifyContent={"space-between"}>
            <Grid item>
                <Typography className={classes.header} variant='h4'>{props.title}</Typography>
            </Grid>
            <Grid item>
                <div className={classes.actions}>
                    {props.children}
                </div>
            </Grid>
        </Grid>
    );
}