import { ArrowForwardIos, Lock, Quiz } from "@mui/icons-material";
import {
  Avatar,
  Box,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { formatQuizWhen, quizAccess } from "@/lib/quizWindow";

const QuizList = ({ quizzes, type }) => {
  const [experts, setExperts] = useState([]);
  const [intermediates, setIntermediates] = useState([]);
  const [beginners, setBeginners] = useState([]);
  useEffect(() => {
    const classifyQuizzes = () => {
      let beginnerItems = [];
      let interItems = [];
      let expertItems = [];
      quizzes.map((item) => {
        if (item.difficulty === "beginner") {
          beginnerItems.push(item);
        }
        if (item.difficulty === "intermediate") {
          interItems.push(item);
        }
        if (item.difficulty === "expert") {
          expertItems.push(item);
        }
      });
      setBeginners(beginnerItems);
      setIntermediates(interItems);
      setExperts(expertItems);
    };

    quizzes && classifyQuizzes();
  }, [quizzes]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const quiz = (item) => {
    const access = quizAccess(item, now);
    const locked = !access.open;
    const windowLabel = access.start
      ? access.phase === "upcoming"
        ? `Opens ${formatQuizWhen(access.start)}`
        : access.phase === "open"
          ? `Open until ${formatQuizWhen(access.end)}`
          : `Closed ${formatQuizWhen(access.end)}`
      : "";
    return (
      <ListItem
        key={item.key}
        secondaryAction={
          locked ? (
            <IconButton
              sx={{
                bgcolor: "#0A192F",
                "&:hover": { bgcolor: "#0A192F" },
              }}
              edge="end"
            >
              <Lock sx={{ color: "white", fontSize: 14 }} />
            </IconButton>
          ) : (
            <Link
              href={
                item.mode === "offline"
                  ? {
                      pathname: `/${type}/offquiz/${item.key}`,
                    }
                  : {
                      pathname: `/${type}/quiz/${item.key}`,
                    }
              }
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <IconButton
                sx={{
                  bgcolor: "#0D9AAC",
                  color: "white",
                  "&:hover": { bgcolor: "#0A8494" },
                }}
                edge="end"
                aria-label="delete"
                disabled={locked}
              >
                <ArrowForwardIos sx={{ color: "white", fontSize: 14 }} />
              </IconButton>
            </Link>
          )
        }
      >
        <ListItemAvatar>
          <Avatar
            sx={{
              bgcolor: "#0D9AAC",
              color: "white",
            }}
          >
            <Quiz sx={{ color: "white" }} />
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={`${item.quizNumber} - ${item.quizTitle}`}
          secondary={`${item.mode} · ${item.duration || 0} min${windowLabel ? ` · ${windowLabel}` : ""}`}
        />
      </ListItem>
    );
  };
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6, lg: 4 }}>
        <Typography
          sx={{
            fontSize: 20,
            fontWeight: 500,
          }}
        >
          Beginner
        </Typography>
        <List>
          {beginners ? (
            beginners.map((item) => quiz(item))
          ) : (
            <ListItem>No quizzes for beginners</ListItem>
          )}
        </List>
      </Grid>
      <Grid size={{ xs: 12, md: 6, lg: 4 }}>
        <Typography
          sx={{
            fontSize: 20,
            fontWeight: 500,
          }}
        >
          Intermediate
        </Typography>
        <List>
          {Object.keys(intermediates).length > 0 ? (
            intermediates.map((item) => quiz(item))
          ) : (
            <ListItem>No quizzes for Intermediates</ListItem>
          )}
        </List>
      </Grid>
      <Grid size={{ xs: 12, md: 6, lg: 4 }}>
        <Typography
          sx={{
            fontSize: 20,
            fontWeight: 500,
          }}
        >
          Expert
        </Typography>
        <List>
          {Object.keys(experts).length > 0 ? (
            experts.map((item) => quiz(item))
          ) : (
            <ListItem>No quizzes for Experts</ListItem>
          )}
        </List>
      </Grid>
    </Grid>
  );
};

export default QuizList;
