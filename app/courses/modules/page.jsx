"use client";
import { db } from "@/firebase";
import { Box, Card, CardContent, Grid, Skeleton, Typography } from "@mui/material";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState, Suspense, useCallback } from "react";
import { Backdrop } from "@mui/material";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";

const ModulesPage = () => {
  const route = useRouter();
  const searchParam = useSearchParams();
  const courseId = searchParam.get("id");
  const { state, ready } = useAuth();
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchModules = useCallback(async () => {
    if (!ready) return;
    if (!courseId) {
      route.back();
      return;
    }
    if (!state?.user) {
      route.replace(`/auth?redirect=${encodeURIComponent(`/courses/modules?id=${courseId}`)}`);
      return;
    }
    try {
      setLoading(true);
      const modulesRef = doc(db, "courses", courseId);
      const docSnapshot = await getDoc(modulesRef);
      if (!docSnapshot.exists()) {
        console.error("Course not found");
        route.back();
        return;
      }
      const courseData = docSnapshot.data();
      const students = Array.isArray(courseData.students) ? courseData.students : [];
      if (!students.includes(state.user.uid)) {
        toast.error("This course opens after the desk confirms your receipt.");
        route.push("/dashboard/courses");
        return;
      }
      setModules(courseData.modules || []);
    } catch (error) {
      console.error("Error fetching modules", error);
    } finally {
      setLoading(false);
    }
  }, [courseId, ready, route, state?.user]);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  return (
    <Box>
      {loading ? (
        // Show Skeleton while loading
        <Box display={"flex"} justifyContent={"center"}>
          <Box sx={{ mx: { xs: 0, sm: 10 } }} mt={15} width={"80%"}>
            <Grid container spacing={2}>
              {[...Array(3)].map((_, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <Card key={index} sx={{ mb: 2 }}>
                    <CardContent>
                      <Skeleton
                        variant="rectangular"
                        width={"100%"}
                        height={118}
                      />
                      <Skeleton variant="text" width={"80%"} height={30} />
                      <Skeleton variant="text" width={"80%"} height={30} />
                      <Skeleton variant="text" width={"50%"} height={30} />
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        </Box>
      ) : modules.length === 0 ? (
        <Box
          width={"100%"}
          display={"flex"}
          justifyContent={"center"}
          alignItems={"center"}
          mt={15}
        >
          <Box sx={{ width: 400 }}>
            <img src="/no_item.png" width={"100%"} height={"auto"} />
            <Typography
              textAlign={"center"}
              fontSize={16}
              my={2}
              fontWeight={"bold"}
            >
              No modules available yet
            </Typography>
          </Box>
        </Box>
      ) : (
        <Box display={"flex"} justifyContent={"center"}>
          <Box sx={{ mx: { xs: 0, sm: 10 } }} mt={15} width={"80%"}>
            <Typography
              sx={{
                fontSize: 24,
                fontWeight: 800,
                color: "gray",
                mt: 1,
              }}
            >
              Modules
            </Typography>
            <Box mt={5}>
              {modules.map((item) => {
                const submodules = Array.isArray(item.submodules) ? item.submodules : [];
                return (
                  <Box key={item.id} sx={{ mb: 1.5, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "16px", overflow: "hidden" }}>
                    <Typography sx={{ px: 2, pt: 1.75, fontWeight: 700, color: "#0A192F" }}>{item.name}</Typography>
                    {submodules.length === 0 ? (
                      <Link href={{ pathname: "/courses/content", query: { id: item.id, courseId } }} style={{ textDecoration: "none" }}>
                        <Box sx={{ px: 2, py: 1.25, color: "#0D9AAC", fontWeight: 600 }}>Open lesson</Box>
                      </Link>
                    ) : (
                      <Box sx={{ display: "flex", flexDirection: "column", pb: 1 }}>
                        {submodules.map((sub) => (
                          <Link key={sub.id} href={{ pathname: "/courses/content", query: { id: sub.id, courseId } }} style={{ textDecoration: "none", color: "inherit" }}>
                            <Box sx={{ px: 2, py: 1.25, color: "#0D9AAC", fontWeight: 600, "&:hover": { bgcolor: "#F0F3F5" } }}>
                              {sub.name}
                            </Box>
                          </Link>
                        ))}
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};
const PageWrapper = () => (
  <Suspense
    fallback={
      <Backdrop
        sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
        open={true}
      >
        <img src={"/loader.gif"} width={100} height={100} />
      </Backdrop>
    }
  >
    <ModulesPage />
  </Suspense>
);
export default PageWrapper;
