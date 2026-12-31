// @ts-nocheck
        $(document).ready(function() {

            //==========================
            // DataTable
            //==========================
            $("#tblMenu").DataTable({
                responsive: true,
                pageLength: 10
            });

            //==========================
            // Default
            //==========================
            $("#rbParent").prop("checked", true);
            showControls("Parent");

            //==========================
            // Menu Type Change
            //==========================
            $("input[name='MenuType']").change(function() {

                showControls($(this).val());

            });

            //==========================
            // Parent Change
            //==========================
            $("#ParentId").change(function() {

                loadChildMenus($(this).val());

            });

            //==========================
            // Add
            //==========================
            $("#btnAdd").click(function() {

                clearForm();

            });

            //==========================
            // Save
            //==========================
            $("#btnSubmit").click(function() {

                var token = $('input[name="__RequestVerificationToken"]').val();

                if ($("#MenuName").val().trim() == "") {

                    GCMS.alert("Please Enter Menu Name");
                    return;

                }

                var parentId = 0;

                if ($("#rbParent").is(":checked")) {

                    parentId = 0;

                }
                else if ($("#rbChild").is(":checked")) {

                    parentId = $("#ParentId").val();

                }
                else {

                    parentId = $("#ChildId").val();

                }

                var model = {

                    MenuId: $("#MenuId").val(),

                    MenuName: $("#MenuName").val(),

                    SortOrder: $("#sortOrder").val(),

                    ParentId: parentId,

                    Icon: $("#icon").val(),

                    MenuUrl: $("#MenuUrl").val(),

                    IsActvFlag: $("#IsActive").is(":checked") ? 1 : 0,

                    IsDelFlag: 0

                };

                $.ajax({

                    url: "/UserMaster/SaveMenu",

                    type: "POST",

                    headers: {
                        RequestVerificationToken: token
                    },

                    data: model,

                    success: function(r) {

                        if (r.success) {

                            GCMS.alert("Saved Successfully");
                            location.reload();

                        }
                        else {

                            GCMS.alert(r.message);

                        }

                    },

                    error: function() {

                        GCMS.alert("Save Failed");

                    }

                });

            });

            //==========================
            // Edit
            //==========================
            $(document).on("click", ".edit", function() {

                var id = $(this).data("id");

                $.get("/UserMaster/GetMenu",
                    { id: id },
                    function(data) {

                        $("#MenuId").val(data.menuId);
                        $("#MenuName").val(data.menuName);
                        $("#MenuUrl").val(data.menuUrl);
                        $("#icon").val(data.icon);
                        $("#sortOrder").val(data.sortOrder);

                        $("#IsActive").prop("checked", data.isActvFlag == 1);

                        // Parent Menu
                        if (data.parentId == null || data.parentId == 0) {

                            $("#rbParent").prop("checked", true);
                            showControls("Parent");

                            return;

                        }

                        // Get Parent Record
                        $.get("/UserMaster/GetMenu",
                            { id: data.parentId },
                            function(parent) {

                                // Child Menu
                                if (parent.parentId == null || parent.parentId == 0) {

                                    $("#rbChild").prop("checked", true);

                                    showControls("Child");

                                    $("#ParentId").val(data.parentId);

                                }
                                else {

                                    // Sub Child Menu

                                    $("#rbSubChild").prop("checked", true);

                                    showControls("SubChild");

                                    $("#ParentId").val(parent.parentId);

                                    loadChildMenus(parent.parentId);

                                    setTimeout(function() {

                                        $("#ChildId").val(data.parentId);

                                    }, 300);

                                }

                            });

                    });

            });

            //==========================
            // Delete
            //==========================
            $(document).on("click", ".delete", function() {
                var id = $(this).data("id");

                GCMS.confirm("Are you sure?", function() {
                    $.post("/UserMaster/DeleteMenu",
                        { id: id },
                        function(r) {
                            if (r.success) {
                                location.reload();
                            } else {
                                GCMS.alert(r.message);
                            }
                        });
                });

            });

            //==========================
            // Reset
            //==========================
            $("#btnReset").click(function() {

                clearForm();

            });

        });


        //==========================
        // Show Controls
        //==========================
        function showControls(type) {

            $("#divParent").addClass("d-none");
            $("#divChild").addClass("d-none");

            if (type == "Parent") {

                $("#lblMenuName").text("Parent Menu Name");

            }
            else if (type == "Child") {

                $("#divParent").removeClass("d-none");

                $("#lblMenuName").text("Child Menu Name");

            }
            else {

                $("#divParent").removeClass("d-none");

                $("#divChild").removeClass("d-none");

                $("#lblMenuName").text("Sub Child Menu Name");

                if ($("#ParentId").val() != "") {

                    loadChildMenus($("#ParentId").val());

                }

            }

        }


        //==========================
        // Load Child Menus
        //==========================
        function loadChildMenus(parentId) {

            $("#ChildId").html('<option value="">Select Child Menu</option>');

            if (parentId == "" || parentId == null)
                return;

            $.get("/UserMaster/GetChildMenus",
                {
                    parentId: parentId
                },
                function(data) {

                    $.each(data, function(i, item) {

                        $("#ChildId").append(
                            '<option value="' + item.menuId + '">' +
                            item.menuName +
                            '</option>');

                    });

                });

        }


        //==========================
        // Clear Form
        //==========================
        function clearForm() {

            $("#MenuId").val("");

            $("#MenuName").val("");

            $("#MenuUrl").val("");

            $("#icon").val("");

            $("#sortOrder").val("");

            $("#ParentId").val("");

            $("#ChildId").html('<option value="">Select Child Menu</option>');

            $("#IsActive").prop("checked", true);

            $("#rbParent").prop("checked", true);

            showControls("Parent");

        }

    